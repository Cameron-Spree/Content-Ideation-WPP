export type ProductId = 'google-ads' | 'gemini' | 'google-shopping';

export type GapStatus = 'covered' | 'planned' | 'gap' | 'needs-update';

export type ChannelOption = 'YouTube' | 'Blog' | 'Paid Ad' | 'Help Center';

export type ContentFormat =
  | 'Short-form Video'
  | 'Interactive Guide'
  | 'Help Center'
  | 'Social Thread'
  | 'Carousel'
  | 'Long-form Article';

export interface GscProvenance {
  query: string;
  impressions: number;
  clicks: number;
  ctr: number;
  position: number;
  existingUrl?: string;
  gscReportUrl?: string;
  publishedAt?: string;
}

export interface RedditProvenance {
  subreddit: string;
  postTitle: string;
  quote: string;
  score: number;
  comments: number;
  threadUrl?: string;
  publishedAt?: string;
}

export interface YoutubeProvenance {
  videoTitle: string;
  comment: string;
  likes: number;
  videoUrl?: string;
  publishedAt?: string;
}

export interface CompetitorProvenance {
  domain: string;
  title: string;
  keyTakeaway: string;
  articleUrl?: string;
  publishedAt?: string;
}

export interface IdeaProvenance {
  gsc?: GscProvenance;
  paa?: string[];
  reddit?: RedditProvenance[];
  youtube?: YoutubeProvenance[];
  competitor?: CompetitorProvenance[];
}

export interface AlternateHook {
  angle: string;
  title: string;
  hook: string;
}

export interface PlannedAssetMeta {
  writer: string;
  targetDate: string;
  stage: 'Draft' | 'In Review' | 'Scheduled';
}

export interface ScoreBreakdown {
  total: number;
  searchDemand: number; // 0-30
  opportunityGap: number; // 0-25
  communityFriction: number; // 0-20
  competitiveSignal: number; // 0-15
  strategicPriority: number; // 0-10
  plannedSuppressed: boolean;
}

export interface ContentIdeaCard {
  id: string;
  productId: ProductId;
  pillar: string;
  demandCluster: string;
  status: GapStatus;
  priorityScore: number; // 1 to 100
  scoreBreakdown?: ScoreBreakdown;

  // Creative Layer
  workingTitle: string;
  coreHook: string;
  recommendedFormats: ContentFormat[];
  primaryKeywords: string[];
  secondaryKeywords: string[];

  // Data Provenance (100% Source Attribution)
  provenance: IdeaProvenance;

  // Interactive Workspace State
  selectedChannels: ChannelOption[];
  shortlisted: boolean;
  archived: boolean;
  liveAssetUrl?: string;
  liveAssetPublishedAt?: string;
  plannedMeta?: PlannedAssetMeta;
  alternateHooks?: AlternateHook[];
}

export interface ProductMeta {
  id: ProductId;
  name: string;
  tagline: string;
  accentColor: string;
  pillars: string[];
}

export interface BrandGuardrails {
  approvedMessagingPillars: string[];
  forbiddenTerminology: string[];
  targetPersonas: string[];
  complianceNotes: string;
}

export interface CrawlerStep {
  step: number;
  title: string;
  detail: string;
}

export interface DataSourceStatus {
  id: string;
  name: string;
  category: 'external' | 'internal';
  method: string;
  status: 'connected' | 'synced' | 'ready' | 'pending-key';
  recordsIngested: number;
  lastSyncedAt: string;
  purpose: string;
  refreshCadence: string;
  fieldsExtracted: string[];
  crawlerSteps: CrawlerStep[];
}

export interface RawSignalItem {
  id: string;
  sourceId:
    | 'gsc'
    | 'paa'
    | 'autocomplete'
    | 'reddit'
    | 'youtube'
    | 'competitor'
    | 'live-inventory'
    | 'planned-roadmap'
    | 'guardrails';
  productId: ProductId;
  headline: string;
  excerpt: string;
  extractedKeywords: string[];
  metricLabel: string;
  referenceUrl: string;
  referenceLabel: string;
  linkedCardId?: string;
  capturedAt: string;
}

export interface PillarMetrics {
  productId: ProductId;
  pillar: string;
  total: number;
  covered: number;
  planned: number;
  gap: number;
  needsUpdate: number;
  coverageRatio: number; // 0 to 100
  totalImpressions: number;
  clusters: Array<{
    name: string;
    total: number;
    gapCount: number;
    needsUpdateCount: number;
    topStatus: GapStatus;
    impressions: number;
  }>;
}

export interface OverallCoverageMetrics {
  total: number;
  covered: number;
  planned: number;
  gap: number;
  needsUpdate: number;
  coverageRatio: number; // 0 to 100
  totalImpressions: number;
  shortlistedCount: number;
  byProduct: Record<
    ProductId,
    {
      total: number;
      covered: number;
      planned: number;
      gap: number;
      needsUpdate: number;
      coverageRatio: number;
      totalImpressions: number;
      pillars: PillarMetrics[];
    }
  >;
}
