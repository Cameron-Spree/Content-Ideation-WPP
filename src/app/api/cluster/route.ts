import { NextRequest, NextResponse } from 'next/server';
import { CLUSTERING_CONFIG } from '@/lib/config';
import { calculateCoverageMetrics, computeScoreBreakdown } from '@/lib/scoring';
import { ContentIdeaCard } from '@/types';

interface ClusterRequestBody {
  cards?: ContentIdeaCard[];
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as ClusterRequestBody;
    const cards = Array.isArray(body.cards) ? body.cards : [];

    // Recompute transparent 0-100 score breakdowns & cluster rollup metrics
    const scoredCards = cards.map((card) => {
      const scoreBreakdown = computeScoreBreakdown(card.provenance, card.status);
      return {
        ...card,
        priorityScore: scoreBreakdown.total,
        scoreBreakdown,
      };
    });

    const metrics = calculateCoverageMetrics(scoredCards);

    // Group by demandCluster to report semantic deduplication stats
    const clusterSummary = new Map<
      string,
      { cluster: string; productId: string; count: number; impressions: number }
    >();

    for (const c of scoredCards) {
      const key = `${c.productId}::${c.demandCluster}`;
      const existing = clusterSummary.get(key) ?? {
        cluster: c.demandCluster,
        productId: c.productId,
        count: 0,
        impressions: 0,
      };
      existing.count += 1;
      existing.impressions += c.provenance.gsc?.impressions ?? 0;
      clusterSummary.set(key, existing);
    }

    const llmProvider = process.env.LLM_PROVIDER || (process.env.OPENAI_API_KEY ? 'openai' : 'deterministic');

    return NextResponse.json({
      ok: true,
      mode:
        process.env.LLM_API_KEY || process.env.OPENAI_API_KEY
          ? `embedding-ready (${llmProvider})`
          : 'deterministic-vector',
      thresholds: CLUSTERING_CONFIG,
      totalCards: scoredCards.length,
      clusterCount: clusterSummary.size,
      coverageRatio: metrics.coverageRatio,
      clusters: Array.from(clusterSummary.values()),
      cards: scoredCards,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        error:
          error instanceof Error ? error.message : 'Failed to run clustering pass',
      },
      { status: 400 }
    );
  }
}
