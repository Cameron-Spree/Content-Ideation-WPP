// =============================================================================
// Centralized Rough-Model Configuration (Section 3 & Section 6)
// Update these thresholds and weights after the manager discovery meeting.
// =============================================================================

export const CLUSTERING_CONFIG = {
  /** Cosine similarity threshold to group raw signals into one topic cluster */
  signalSimilarityThreshold: 0.88,
  /** Cosine similarity threshold to match a cluster against planned roadmap items */
  roadmapMatchThreshold: 0.8,
  /** Cosine similarity threshold to match a cluster against live inventory URLs */
  inventoryMatchThreshold: 0.82,
} as const;

export const STALENESS_CONFIG = {
  /** Content older than this many months is flagged as Needs Update */
  maxAgeMonths: 12,
  /** GSC CTR (%) below this with high impressions triggers Needs Update */
  lowCtrThreshold: 1.0,
  /** Minimum impressions required for low-CTR refresh flagging */
  highImpressionsThreshold: 10_000,
  /** Average position worse than this (higher number) triggers Needs Update */
  positionThreshold: 5.0,
} as const;

export const SCORING_WEIGHTS = {
  /** Search Demand Score (0–30 pts): log-scaled GSC impressions or Keyword Planner volume */
  searchDemandMax: 30,
  /** Opportunity / Gap Score (0–25 pts): Content Gap or high-impression/low-CTR refresh */
  opportunityGapMax: 25,
  /** Community Friction Score (0–20 pts): Reddit threads + YouTube unanswered comments */
  communityFrictionMax: 20,
  /** Competitive / Industry Signal Score (0–15 pts): multiple industry RSS feeds */
  competitiveSignalMax: 15,
  /** Strategic Priority Modifier (0–10 pts): matches priority pillar in guardrails */
  strategicPriorityMax: 10,
  /** Cap applied when a topic is already Planned on the roadmap trix */
  plannedSuppressionCap: 45,
  /** Cap applied when a topic is already Covered & healthy */
  coveredCap: 62,
} as const;

/**
 * Built-in question-mining regex (Section 4 & 6.2) to extract PAA-style
 * question queries from GSC without scraping Google SERPs.
 */
export const QUESTION_MINING_REGEX =
  /^(who|what|why|how|when|where|can|does|is|vs)\b|\b(without|error|fix)\b/i;

/**
 * Roadmap stages that suppress duplicate gap alerts by marking clusters as "Planned"
 * (Update after Section 3.3 Q11).
 */
export const ROADMAP_ACTIVE_STAGES = [
  'draft',
  'in review',
  'scheduled',
  'pitched',
  'in progress',
];

export function getConnectorEnvConfig() {
  const splitCsv = (val?: string) =>
    (val ?? '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

  return {
    redditSubreddits: splitCsv(
      process.env.REDDIT_SUBREDDITS || 'GoogleAds,PPC,GoogleWorkspace,ecommerce'
    ),
    industryRssFeeds: splitCsv(process.env.INDUSTRY_RSS_FEEDS),
    clientSitemapUrls: splitCsv(process.env.CLIENT_SITEMAP_URLS),
    gscSiteUrls: splitCsv(process.env.GSC_SITE_URLS),
    youtubeSeedIds: splitCsv(process.env.YOUTUBE_SEED_VIDEO_OR_CHANNEL_IDS),
  };
}
