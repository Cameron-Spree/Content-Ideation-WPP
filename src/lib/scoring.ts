import {
  ContentIdeaCard,
  GapStatus,
  IdeaProvenance,
  OverallCoverageMetrics,
  PillarMetrics,
  ProductId,
} from '@/types';

const PRODUCT_IDS: ProductId[] = ['google-ads', 'gemini', 'google-shopping'];

export function countSignals(provenance: IdeaProvenance): number {
  let count = 0;
  if (provenance.gsc) count += 1;
  if (provenance.paa?.length) count += provenance.paa.length;
  if (provenance.reddit?.length) count += provenance.reddit.length;
  if (provenance.youtube?.length) count += provenance.youtube.length;
  if (provenance.competitor?.length) count += provenance.competitor.length;
  return count;
}

export function computePriorityScore(
  provenance: IdeaProvenance,
  status: GapStatus
): number {
  let score = 45;

  if (provenance.gsc) {
    const impBoost = Math.min(25, Math.round(provenance.gsc.impressions / 1200));
    score += impBoost;
    if (provenance.gsc.ctr < 1.0 && provenance.gsc.impressions >= 10000) {
      score += 12;
    }
  }

  if (provenance.reddit?.length) {
    const topReddit = Math.max(...provenance.reddit.map((r) => r.score + r.comments * 2));
    score += Math.min(15, Math.round(topReddit / 45));
  }

  if (provenance.paa?.length) {
    score += Math.min(10, provenance.paa.length * 3);
  }

  if (status === 'gap') score += 5;
  if (status === 'needs-update') score += 3;
  if (status === 'covered') score = Math.min(score, 62);

  return Math.max(1, Math.min(100, score));
}

export function calculateCoverageMetrics(
  cards: ContentIdeaCard[]
): OverallCoverageMetrics {
  const activeCards = cards.filter((c) => !c.archived);

  const countStatuses = (subset: ContentIdeaCard[]) => {
    let covered = 0;
    let planned = 0;
    let gap = 0;
    let needsUpdate = 0;
    let totalImpressions = 0;

    for (const card of subset) {
      if (card.status === 'covered') covered += 1;
      else if (card.status === 'planned') planned += 1;
      else if (card.status === 'gap') gap += 1;
      else if (card.status === 'needs-update') needsUpdate += 1;

      if (card.provenance.gsc?.impressions) {
        totalImpressions += card.provenance.gsc.impressions;
      }
    }

    const total = subset.length;
    const coverageRatio = total > 0 ? Math.round((covered / total) * 100) : 0;

    return {
      total,
      covered,
      planned,
      gap,
      needsUpdate,
      coverageRatio,
      totalImpressions,
    };
  };

  const overall = countStatuses(activeCards);
  const shortlistedCount = activeCards.filter((c) => c.shortlisted).length;

  const byProduct = {} as OverallCoverageMetrics['byProduct'];

  for (const productId of PRODUCT_IDS) {
    const productCards = activeCards.filter((c) => c.productId === productId);
    const productSummary = countStatuses(productCards);

    const pillarMap = new Map<string, ContentIdeaCard[]>();
    for (const card of productCards) {
      const existing = pillarMap.get(card.pillar) ?? [];
      existing.push(card);
      pillarMap.set(card.pillar, existing);
    }

    const pillars: PillarMetrics[] = Array.from(pillarMap.entries()).map(
      ([pillar, pCards]) => {
        const pStats = countStatuses(pCards);

        const clusterMap = new Map<string, ContentIdeaCard[]>();
        for (const c of pCards) {
          const arr = clusterMap.get(c.demandCluster) ?? [];
          arr.push(c);
          clusterMap.set(c.demandCluster, arr);
        }

        const clusters = Array.from(clusterMap.entries()).map(
          ([name, cCards]) => {
            const gapCount = cCards.filter((x) => x.status === 'gap').length;
            const needsUpdateCount = cCards.filter(
              (x) => x.status === 'needs-update'
            ).length;
            const plannedCount = cCards.filter(
              (x) => x.status === 'planned'
            ).length;
            let topStatus: GapStatus = 'covered';
            if (gapCount > 0) topStatus = 'gap';
            else if (needsUpdateCount > 0) topStatus = 'needs-update';
            else if (plannedCount > 0) topStatus = 'planned';

            const impressions = cCards.reduce(
              (sum, x) => sum + (x.provenance.gsc?.impressions ?? 0),
              0
            );

            return {
              name,
              total: cCards.length,
              gapCount,
              needsUpdateCount,
              topStatus,
              impressions,
            };
          }
        );

        return {
          productId,
          pillar,
          ...pStats,
          clusters,
        };
      }
    );

    byProduct[productId] = {
      ...productSummary,
      pillars,
    };
  }

  return {
    ...overall,
    shortlistedCount,
    byProduct,
  };
}

export function formatImpressions(num: number): string {
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1)}K`;
  return String(num);
}
