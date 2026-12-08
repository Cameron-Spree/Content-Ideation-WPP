import { ProductId } from '@/types';

export type ConnectorSourceType =
  | 'gsc'
  | 'keyword_planner'
  | 'reddit_rss'
  | 'youtube'
  | 'industry_rss'
  | 'sitemap'
  | 'sheets_trix';

export interface NormalizedSignal {
  source_type: 'gsc' | 'keyword_planner' | 'reddit_rss' | 'youtube' | 'industry_rss';
  product_tag: ProductId | string;
  external_id: string;
  title_or_query: string;
  body_snippet: string;
  source_url: string;
  intent_category: 'question' | 'friction' | 'trend' | 'general';
  metrics: Record<string, number | string | boolean>;
  ingested_at: string;
}

export interface NormalizedInventoryItem {
  url: string;
  product_tag: ProductId | string;
  page_title: string;
  meta_description: string;
  primary_h1: string;
  last_modified?: string;
}

export interface NormalizedRoadmapItem {
  working_title: string;
  target_product: ProductId | string;
  target_keywords: string;
  assigned_writer: string;
  target_date?: string;
  stage: string;
}

export interface ConnectorSyncResult {
  source: ConnectorSourceType;
  status: 'success' | 'error' | 'skipped';
  recordsIngested: number;
  signals?: NormalizedSignal[];
  inventory?: NormalizedInventoryItem[];
  roadmap?: NormalizedRoadmapItem[];
  errorMessage?: string;
}
