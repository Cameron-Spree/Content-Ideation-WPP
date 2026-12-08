-- =============================================================================
-- Content Ideation Engine — Supabase PostgreSQL + pgvector Schema (Section 6.1)
-- Run this migration in your Supabase SQL Editor once your project is created.
-- =============================================================================

-- Enable pgvector for 768-dimensional semantic embeddings
CREATE EXTENSION IF NOT EXISTS vector;

-- 1. External & Internal Raw Signals
CREATE TABLE IF NOT EXISTS signals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_type TEXT NOT NULL CHECK (
    source_type IN (
      'gsc',
      'keyword_planner',
      'reddit_rss',
      'youtube',
      'industry_rss'
    )
  ),
  product_tag TEXT NOT NULL,
  external_id TEXT NOT NULL,
  title_or_query TEXT NOT NULL,
  body_snippet TEXT DEFAULT '',
  source_url TEXT NOT NULL,
  intent_category TEXT DEFAULT 'general',
  metrics JSONB DEFAULT '{}'::jsonb,
  embedding VECTOR(768),
  ingested_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (source_type, external_id)
);

CREATE INDEX IF NOT EXISTS idx_signals_source_product
  ON signals (source_type, product_tag);

-- 2. Live Content Inventory (from XML Sitemaps or Screaming Frog CSV)
CREATE TABLE IF NOT EXISTS inventory_urls (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  url TEXT NOT NULL UNIQUE,
  product_tag TEXT NOT NULL,
  page_title TEXT DEFAULT '',
  meta_description TEXT DEFAULT '',
  primary_h1 TEXT DEFAULT '',
  last_modified TIMESTAMPTZ,
  embedding VECTOR(768),
  synced_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_inventory_urls_product
  ON inventory_urls (product_tag);

-- 3. Planned Content Roadmap ("Trix" Google Sheet / CSV)
CREATE TABLE IF NOT EXISTS roadmap_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  working_title TEXT NOT NULL,
  target_product TEXT NOT NULL,
  target_keywords TEXT DEFAULT '',
  assigned_writer TEXT DEFAULT '',
  target_date DATE,
  stage TEXT NOT NULL DEFAULT 'Draft',
  embedding VECTOR(768),
  synced_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (working_title, target_product)
);

CREATE INDEX IF NOT EXISTS idx_roadmap_items_product_stage
  ON roadmap_items (target_product, stage);

-- 4. Product Guidelines & Brand Guardrails
CREATE TABLE IF NOT EXISTS guardrails (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_tag TEXT NOT NULL UNIQUE,
  approved_pillars JSONB NOT NULL DEFAULT '[]'::jsonb,
  forbidden_terms JSONB NOT NULL DEFAULT '[]'::jsonb,
  target_personas JSONB NOT NULL DEFAULT '[]'::jsonb,
  compliance_notes TEXT DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Semantic Topic Clusters & Coverage Classification
CREATE TABLE IF NOT EXISTS clusters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  canonical_topic TEXT NOT NULL,
  product_tag TEXT NOT NULL,
  coverage_status TEXT NOT NULL CHECK (
    coverage_status IN ('content_gap', 'needs_update', 'covered', 'planned')
  ),
  matched_inventory_url_id UUID REFERENCES inventory_urls(id) ON DELETE SET NULL,
  matched_roadmap_item_id UUID REFERENCES roadmap_items(id) ON DELETE SET NULL,
  centroid_embedding VECTOR(768),
  signal_count INT NOT NULL DEFAULT 0,
  total_impressions INT NOT NULL DEFAULT 0,
  avg_ctr FLOAT NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_clusters_product_status
  ON clusters (product_tag, coverage_status);

-- 6. Prioritized Idea Cards (Triage & Shortlist)
CREATE TABLE IF NOT EXISTS idea_cards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cluster_id UUID REFERENCES clusters(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  angle_summary TEXT NOT NULL,
  recommended_format TEXT DEFAULT 'Long-form Article',
  target_product TEXT NOT NULL,
  coverage_status TEXT NOT NULL CHECK (
    coverage_status IN ('content_gap', 'needs_update', 'covered', 'planned')
  ),
  priority_score FLOAT NOT NULL DEFAULT 50,
  score_breakdown JSONB DEFAULT '{}'::jsonb,
  evidence_links JSONB NOT NULL DEFAULT '[]'::jsonb,
  outline_h2s JSONB NOT NULL DEFAULT '[]'::jsonb,
  compliance_flags JSONB NOT NULL DEFAULT '[]'::jsonb,
  triage_status TEXT NOT NULL DEFAULT 'inbox' CHECK (
    triage_status IN ('inbox', 'shortlisted', 'dismissed')
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_idea_cards_triage_score
  ON idea_cards (triage_status, priority_score DESC);

-- 7. Connector Sync Audit Log
CREATE TABLE IF NOT EXISTS sync_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_type TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('running', 'success', 'error')),
  records_ingested INT NOT NULL DEFAULT 0,
  error_message TEXT,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

-- =============================================================================
-- Vector Similarity Search Helpers (pgvector cosine distance <=>)
-- =============================================================================

CREATE OR REPLACE FUNCTION match_inventory_urls(
  query_embedding VECTOR(768),
  match_threshold FLOAT DEFAULT 0.82,
  match_count INT DEFAULT 5,
  filter_product TEXT DEFAULT NULL
)
RETURNS TABLE (
  id UUID,
  url TEXT,
  product_tag TEXT,
  page_title TEXT,
  last_modified TIMESTAMPTZ,
  similarity FLOAT
)
LANGUAGE sql STABLE
AS $$
  SELECT
    i.id,
    i.url,
    i.product_tag,
    i.page_title,
    i.last_modified,
    1 - (i.embedding <=> query_embedding) AS similarity
  FROM inventory_urls i
  WHERE i.embedding IS NOT NULL
    AND (filter_product IS NULL OR i.product_tag = filter_product)
    AND 1 - (i.embedding <=> query_embedding) >= match_threshold
  ORDER BY i.embedding <=> query_embedding
  LIMIT match_count;
$$;

CREATE OR REPLACE FUNCTION match_roadmap_items(
  query_embedding VECTOR(768),
  match_threshold FLOAT DEFAULT 0.80,
  match_count INT DEFAULT 5,
  filter_product TEXT DEFAULT NULL
)
RETURNS TABLE (
  id UUID,
  working_title TEXT,
  target_product TEXT,
  assigned_writer TEXT,
  target_date DATE,
  stage TEXT,
  similarity FLOAT
)
LANGUAGE sql STABLE
AS $$
  SELECT
    r.id,
    r.working_title,
    r.target_product,
    r.assigned_writer,
    r.target_date,
    r.stage,
    1 - (r.embedding <=> query_embedding) AS similarity
  FROM roadmap_items r
  WHERE r.embedding IS NOT NULL
    AND (filter_product IS NULL OR r.target_product = filter_product)
    AND 1 - (r.embedding <=> query_embedding) >= match_threshold
  ORDER BY r.embedding <=> query_embedding
  LIMIT match_count;
$$;
