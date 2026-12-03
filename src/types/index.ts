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
}

export interface RedditProvenance {
  subreddit: string;
  postTitle: string;
  quote: string;
  score: number;
  comments: number;
}

export interface YoutubeProvenance {
  videoTitle: string;
  comment: string;
  likes: number;
}

export interface CompetitorProvenance {
  domain: string;
  title: string;
  keyTakeaway: string;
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

export interface ContentIdeaCard {
  id: string;
  productId: ProductId;
  pillar: string;
  demandCluster: string;
  status: GapStatus;
  priorityScore: number; // 1 to 100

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

export interface DataSourceStatus {
  id: string;
  name: string;
  category: 'external' | 'internal';
  method: string;
  status: 'connected' | 'synced' | 'ready' | 'pending-key';
  recordsIngested: number;
  lastSyncedAt: string;
  purpose: string;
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
