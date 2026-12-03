'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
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
    color: '#059669',
    desc: 'High-confidence match (>= 0.82) to live URL',
  },
  {
    key: 'planned',
    label: 'Planned (In Pipeline)',
    color: '#D97706',
    desc: 'Matched to active roadmap asset',
  },
  {
    key: 'gap',
    label: 'Content Gap',
    color: '#DC2626',
    desc: 'White space demand with zero live/planned match',
  },
  {
    key: 'needs-update',
    label: 'Needs Update',
    color: '#EA580C',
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
      {/* Page Intro + WPP Pill CTA */}
      <div className="flex flex-wrap items-end justify-between gap-6 pt-2">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#000050] border border-[#DFDFE6]">
            <span className="h-2 w-2 rounded-full bg-[#B1FD43]" />
            01 • Executive Coverage Matrix
          </span>
          <h1 className="mt-3 text-3xl font-light tracking-tight text-[#000050] sm:text-4xl">
            Product &amp; Pillar <strong className="font-semibold">Intent Coverage</strong>
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#242433]">
            Real-time demand clusters mapped against Google&apos;s live URL
            inventory and active editorial roadmaps. Click any bar segment or
            pillar to open the Rapid Triage Deck.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5">
            <Link
              href="/triage?status=gap"
              className="inline-flex items-center gap-2 rounded-full bg-[#000050] px-5 py-2.5 text-xs font-medium text-white transition-colors hover:bg-[#0A1E78]"
            >
              <Flame className="h-3.5 w-3.5 text-[#B1FD43]" />
              <span>Triage {metrics.gap} Content Gaps</span>
            </Link>
            <Link
              href="/triage?status=gap"
              aria-label="Go to Content Gaps"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-[#000050] text-white transition-transform hover:scale-105 hover:bg-[#0A1E78]"
            >
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
          <Link
            href="/shortlist"
            className="inline-flex items-center gap-2 rounded-full border border-[#DFDFE6] bg-white px-4 py-2.5 text-xs font-medium text-[#000050] hover:border-[#000050]"
          >
            <Star className="h-3.5 w-3.5 text-[#5465FF]" />
            <span>Sprint Shortlist ({metrics.shortlistedCount})</span>
          </Link>
        </div>
      </div>

      {/* Executive KPI Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <div className="wpp-card p-5">
          <div className="flex items-center justify-between text-xs text-[#595966]">
            <span>Coverage Ratio</span>
            <CheckCircle2 className="h-4 w-4 text-[#059669]" />
          </div>
          <div className="mt-2 text-3xl font-light text-[#000050]">
            {metrics.coverageRatio}%
          </div>
          <div className="mt-1 text-[11px] text-[#595966]">
            {metrics.covered} of {metrics.total} demand clusters live
          </div>
        </div>

        <div className="wpp-card p-5">
          <div className="flex items-center justify-between text-xs text-[#595966]">
            <span>White Space Gaps</span>
            <AlertCircle className="h-4 w-4 text-[#DC2626]" />
          </div>
          <div className="mt-2 text-3xl font-light text-[#DC2626]">
            {metrics.gap}
          </div>
          <div className="mt-1 text-[11px] text-[#595966]">
            Unclaimed search &amp; forum demand
          </div>
        </div>

        <div className="wpp-card p-5">
          <div className="flex items-center justify-between text-xs text-[#595966]">
            <span>Needs Update</span>
            <Flame className="h-4 w-4 text-[#EA580C]" />
          </div>
          <div className="mt-2 text-3xl font-light text-[#EA580C]">
            {metrics.needsUpdate}
          </div>
          <div className="mt-1 text-[11px] text-[#595966]">
            CTR &lt; 1% or stale documentation
          </div>
        </div>

        <div className="wpp-card p-5">
          <div className="flex items-center justify-between text-xs text-[#595966]">
            <span>In Pipeline</span>
            <Clock className="h-4 w-4 text-[#D97706]" />
          </div>
          <div className="mt-2 text-3xl font-light text-[#D97706]">
            {metrics.planned}
          </div>
          <div className="mt-1 text-[11px] text-[#595966]">
            Matched to active roadmap writers
          </div>
        </div>

        <div className="wpp-card col-span-2 p-5 lg:col-span-1">
          <div className="flex items-center justify-between text-xs text-[#595966]">
            <span>Monthly Demand</span>
            <TrendingUp className="h-4 w-4 text-[#5465FF]" />
          </div>
          <div className="mt-2 text-3xl font-light text-[#000050]">
            {formatImpressions(metrics.totalImpressions)}
          </div>
          <div className="mt-1 text-[11px] text-[#595966]">
            Verified GSC monthly impressions
          </div>
        </div>
      </div>

      {/* Product Tabs + Status Legend */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#DFDFE6] bg-white p-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedProduct('all')}
            className={`rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
              selectedProduct === 'all'
                ? 'bg-[#000050] text-white'
                : 'bg-[#F0F0F0] text-[#242433] hover:text-[#000050]'
            }`}
          >
            All Products ({metrics.total})
          </button>
          {PRODUCTS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setSelectedProduct(p.id)}
              className={`rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
                selectedProduct === p.id
                  ? 'bg-[#000050] text-white'
                  : 'bg-[#F0F0F0] text-[#242433] hover:text-[#000050]'
              }`}
            >
              {p.name} ({metrics.byProduct[p.id]?.total ?? 0})
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-4 text-[11px] text-[#595966]">
          {STATUS_LEGEND.map((item) => (
            <div
              key={item.key}
              className="flex items-center gap-1.5"
              title={item.desc}
            >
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
        {visibleProducts.map((product, pIdx) => {
          const pStats = metrics.byProduct[product.id];
          if (!pStats) return null;

          return (
            <section
              key={product.id}
              className="rounded-xl border border-[#DFDFE6] bg-white p-6"
            >
              {/* Product Header */}
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#ECECF2] pb-5">
                <div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-semibold text-[#5465FF]">
                      0{pIdx + 1}
                    </span>
                    <h2 className="text-xl font-medium text-[#000050]">
                      {product.name}
                    </h2>
                    <span className="rounded-full border border-[#DFDFE6] bg-[#F7F7F9] px-2.5 py-0.5 text-xs font-semibold text-[#000050]">
                      {pStats.coverageRatio}% Covered
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#595966]">
                    {product.tagline}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="text-right">
                    <div className="text-xs font-semibold text-[#000050]">
                      {formatImpressions(pStats.totalImpressions)} imp/mo
                    </div>
                    <div className="text-[11px] text-[#595966]">
                      {pStats.gap} gaps • {pStats.needsUpdate} refresh
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigateTriage(product.id)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#DFDFE6] bg-[#F7F7F9] px-3.5 py-2 text-xs font-medium text-[#000050] hover:border-[#000050]"
                  >
                    <Layers className="h-3.5 w-3.5 text-[#5465FF]" />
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
                      className="flex flex-col justify-between rounded-xl border border-[#DFDFE6] bg-[#FAFAF0]/60 p-5 transition-colors hover:border-[#5465FF]"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm font-semibold text-[#000050] leading-snug">
                            {pillar.pillar}
                          </h3>
                          <span className="shrink-0 rounded-full bg-white border border-[#DFDFE6] px-2 py-0.5 text-[11px] font-medium text-[#595966]">
                            {pillar.total} clusters
                          </span>
                        </div>

                        <div className="mt-1 text-[11px] text-[#595966]">
                          {formatImpressions(pillar.totalImpressions)} monthly
                          GSC impressions
                        </div>

                        {/* Multi-colored Segmented Progress Bar */}
                        <div className="mt-4 flex h-3 w-full overflow-hidden rounded-full bg-[#E6E6EE]">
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
                              className="h-full bg-[#059669] transition-opacity hover:opacity-85"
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
                              className="h-full bg-[#D97706] transition-opacity hover:opacity-85"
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
                              className="h-full bg-[#DC2626] transition-opacity hover:opacity-85"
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
                              className="h-full bg-[#EA580C] transition-opacity hover:opacity-85"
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
                            className="rounded-sm border border-[#A7F3D0] bg-[#ECFDF5] px-2 py-0.5 font-medium text-[#059669] hover:bg-[#D1FAE5]"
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
                            className="rounded-sm border border-[#FDE68A] bg-[#FFFBEB] px-2 py-0.5 font-medium text-[#B45309] hover:bg-[#FEF3C7]"
                          >
                            {pillar.planned} Planned
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              navigateTriage(product.id, pillar.pillar, 'gap')
                            }
                            className="rounded-sm border border-[#FECACA] bg-[#FEF2F2] px-2 py-0.5 font-medium text-[#DC2626] hover:bg-[#FEE2E2]"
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
                            className="rounded-sm border border-[#FED7AA] bg-[#FFF7ED] px-2 py-0.5 font-medium text-[#C2410C] hover:bg-[#FFEDD5]"
                          >
                            {pillar.needsUpdate} Refresh
                          </button>
                        </div>

                        {/* Intent Demand Clusters Preview */}
                        <div className="mt-4 space-y-1.5 border-t border-[#ECECF2] pt-3">
                          <div className="text-[10px] font-semibold uppercase tracking-wider text-[#595966]">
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
                              className="flex w-full items-center justify-between gap-2 rounded-md px-2 py-1 text-left text-xs text-[#242433] hover:bg-white hover:text-[#000050]"
                            >
                              <span className="truncate">{cluster.name}</span>
                              <span
                                className={`h-2 w-2 shrink-0 rounded-full ${
                                  cluster.topStatus === 'gap'
                                    ? 'bg-[#DC2626]'
                                    : cluster.topStatus === 'needs-update'
                                    ? 'bg-[#EA580C]'
                                    : cluster.topStatus === 'planned'
                                    ? 'bg-[#D97706]'
                                    : 'bg-[#059669]'
                                }`}
                              />
                            </button>
                          ))}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => navigateTriage(product.id, pillar.pillar)}
                        className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-full border border-[#DFDFE6] bg-white py-2 text-xs font-medium text-[#000050] transition-colors hover:bg-[#000050] hover:text-white hover:border-[#000050]"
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
