import {
  ContentIdeaCard,
  GapStatus,
  IdeaProvenance,
  OverallCoverageMetrics,
  PillarMetrics,
  ProductId,
  ScoreBreakdown,
} from '@/types';
import {
  QUESTION_MINING_REGEX,
  SCORING_WEIGHTS,
  STALENESS_CONFIG,
} from './config';

const PRODUCT_IDS: ProductId[] = ['google-ads', 'gemini', 'google-shopping'];

export function isQuestionQuery(query: string): boolean {
  return QUESTION_MINING_REGEX.test(query.trim());
}

export function countSignals(provenance: IdeaProvenance): number {
  let count = 0;
  if (provenance.gsc) count += 1;
  if (provenance.paa?.length) count += provenance.paa.length;
  if (provenance.reddit?.length) count += provenance.reddit.length;
  if (provenance.youtube?.length) count += provenance.youtube.length;
  if (provenance.competitor?.length) count += provenance.competitor.length;
  return count;
}

/**
 * Transparent 0-100 composite scoring engine (Section 6.3):
 * - Search Demand (0-30): Log-scaled GSC impressions
 * - Opportunity / Gap (0-25): Content Gap or low-CTR / rank > 5 Refresh
 * - Community Friction (0-20): Reddit upvotes/comments + YouTube comment likes
 * - Competitive / Industry Signal (0-15): Industry RSS / competitor coverage
 * - Strategic Priority (0-10): Alignment with approved product pillars
 */
export function computeScoreBreakdown(
  provenance: IdeaProvenance,
  status: GapStatus,
  strategicMatch = true
): ScoreBreakdown {
  // 1. Search Demand (0-30) via log10 scaling of impressions
  let searchDemand = 0;
  if (provenance.gsc?.impressions && provenance.gsc.impressions > 0) {
    // 1,000 impressions -> ~15 pts, 10,000 -> ~20 pts, 50,000+ -> ~28-30 pts
    const logScore = Math.log10(provenance.gsc.impressions + 1) * 6;
    searchDemand = Math.min(
      SCORING_WEIGHTS.searchDemandMax,
      Math.max(4, Math.round(logScore))
    );
  }

  // 2. Opportunity / Gap (0-25)
  let opportunityGap = 0;
  if (status === 'gap') {
    opportunityGap = 20;
    if (provenance.paa?.length) {
      opportunityGap = Math.min(
        SCORING_WEIGHTS.opportunityGapMax,
        opportunityGap + Math.min(5, provenance.paa.length * 2)
      );
    }
  } else if (status === 'needs-update') {
    opportunityGap = 14;
    if (
      provenance.gsc &&
      provenance.gsc.ctr < STALENESS_CONFIG.lowCtrThreshold &&
      provenance.gsc.impressions >= STALENESS_CONFIG.highImpressionsThreshold
    ) {
      opportunityGap += 8;
    }
    if (
      provenance.gsc &&
      provenance.gsc.position > STALENESS_CONFIG.positionThreshold
    ) {
      opportunityGap += 3;
    }
    opportunityGap = Math.min(
      SCORING_WEIGHTS.opportunityGapMax,
      opportunityGap
    );
  } else if (status === 'covered') {
    opportunityGap = 4;
  } else if (status === 'planned') {
    opportunityGap = 2;
  }

  // 3. Community Friction (0-20)
  let communityFriction = 0;
  if (provenance.reddit?.length) {
    const redditSignal = provenance.reddit.reduce(
      (sum, r) => sum + r.score + r.comments * 2,
      0
    );
    communityFriction += Math.min(14, Math.max(4, Math.round(redditSignal / 35)));
  }
  if (provenance.youtube?.length) {
    const ytLikes = provenance.youtube.reduce((sum, y) => sum + y.likes, 0);
    communityFriction += Math.min(8, Math.max(2, Math.round(ytLikes / 30)));
  }
  communityFriction = Math.min(
    SCORING_WEIGHTS.communityFrictionMax,
    communityFriction
  );

  // 4. Competitive / Industry Signal (0-15)
  let competitiveSignal = 0;
  if (provenance.competitor?.length) {
    competitiveSignal = Math.min(
      SCORING_WEIGHTS.competitiveSignalMax,
      provenance.competitor.length * 6 + (status === 'gap' ? 3 : 0)
    );
  }

  // 5. Strategic Priority Modifier (0-10)
  const strategicPriority = strategicMatch
    ? SCORING_WEIGHTS.strategicPriorityMax
    : 4;

  let total =
    searchDemand +
    opportunityGap +
    communityFriction +
    competitiveSignal +
    strategicPriority;

  const plannedSuppressed = status === 'planned';
  if (plannedSuppressed) {
    total = Math.min(total, SCORING_WEIGHTS.plannedSuppressionCap);
  } else if (status === 'covered') {
    total = Math.min(total, SCORING_WEIGHTS.coveredCap);
  }

  total = Math.max(1, Math.min(100, Math.round(total)));

  return {
    total,
    searchDemand,
    opportunityGap,
    communityFriction,
    competitiveSignal,
    strategicPriority,
    plannedSuppressed,
  };
}

export function computePriorityScore(
  provenance: IdeaProvenance,
  status: GapStatus,
  strategicMatch = true
): number {
  return computeScoreBreakdown(provenance, status, strategicMatch).total;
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

export interface SignalAgeBadge {
  label: string;
  tone: 'fresh' | 'recent' | 'aging';
  badgeClasses: string;
  fullDate: string;
}

export function formatSignalAge(dateInput?: string): SignalAgeBadge | null {
  if (!dateInput) return null;
  const normalized = dateInput.replace(' UTC', 'Z').replace(' ', 'T');
  const parsed = new Date(normalized.includes('T') || /^\d{4}-\d{2}-\d{2}$/.test(dateInput) ? normalized : dateInput);
  if (Number.isNaN(parsed.getTime())) return null;

  const diffMs = Math.max(0, Date.now() - parsed.getTime());
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  let label: string;
  if (diffDays === 0) label = 'Today';
  else if (diffDays === 1) label = '1d ago';
  else if (diffDays < 14) label = `${diffDays}d ago`;
  else if (diffDays < 60) label = `${Math.floor(diffDays / 7)}w ago`;
  else if (diffDays < 365) label = `${Math.floor(diffDays / 30)}mo ago`;
  else label = `${Math.floor(diffDays / 365)}y ago`;

  const tone: SignalAgeBadge['tone'] =
    diffDays <= 30 ? 'fresh' : diffDays <= 120 ? 'recent' : 'aging';

  const badgeClasses =
    tone === 'fresh'
      ? 'bg-[#ECFDF5] text-[#059669] border-[#A7F3D0]'
      : tone === 'recent'
      ? 'bg-[#EEF0FF] text-[#000050] border-[#C7CEFF]'
      : 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]';

  return {
    label,
    tone,
    badgeClasses,
    fullDate: parsed.toISOString().slice(0, 10),
  };
}

export function getNewestSignalAge(provenance: IdeaProvenance): SignalAgeBadge | null {
  const dates: string[] = [];
  if (provenance.gsc?.publishedAt) dates.push(provenance.gsc.publishedAt);
  for (const r of provenance.reddit ?? []) {
    if (r.publishedAt) dates.push(r.publishedAt);
  }
  for (const y of provenance.youtube ?? []) {
    if (y.publishedAt) dates.push(y.publishedAt);
  }
  for (const c of provenance.competitor ?? []) {
    if (c.publishedAt) dates.push(c.publishedAt);
  }
  if (!dates.length) return null;

  let newestTime = -Infinity;
  let newestStr = dates[0];
  for (const d of dates) {
    const t = new Date(d).getTime();
    if (!Number.isNaN(t) && t > newestTime) {
      newestTime = t;
      newestStr = d;
    }
  }
  return formatSignalAge(newestStr);
}
