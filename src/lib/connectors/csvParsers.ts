import { ProductId } from '@/types';
import { isQuestionQuery } from '../scoring';
import {
  NormalizedInventoryItem,
  NormalizedRoadmapItem,
  NormalizedSignal,
} from './types';

/**
 * Lightweight RFC-4180 CSV/TSV line parser that handles quoted commas and tabs.
 */
export function parseDelimitedRows(rawText: string): string[][] {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (!lines.length) return [];

  const delimiter = lines[0].includes('\t') && !lines[0].includes(',') ? '\t' : ',';

  return lines.map((line) => {
    const cells: string[] = [];
    let current = '';
    let inQuotes = false;

    for (let i = 0; i < line.length; i += 1) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i += 1;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === delimiter && !inQuotes) {
        cells.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    cells.push(current.trim());
    return cells;
  });
}

function normalizeHeader(h: string): string {
  return h.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function toNumber(val?: string): number {
  if (!val) return 0;
  const cleaned = val.replace(/[%,\s]/g, '');
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : 0;
}

/**
 * Parses Google Search Console UI CSV exports (Query, Clicks, Impressions, CTR, Position, Page).
 * Automatically flags question queries via QUESTION_MINING_REGEX (Section 6.2).
 */
export function parseGscCsv(
  csvText: string,
  productTag: ProductId = 'google-ads'
): NormalizedSignal[] {
  const rows = parseDelimitedRows(csvText);
  if (!rows.length) return [];

  const headers = rows[0].map(normalizeHeader);
  const hasHeader = headers.some(
    (h) => h.includes('query') || h.includes('top queries') || h.includes('impressions')
  );
  const dataRows = hasHeader ? rows.slice(1) : rows;

  const findCol = (patterns: string[], fallbackIdx: number) => {
    if (!hasHeader) return fallbackIdx;
    const idx = headers.findIndex((h) => patterns.some((p) => h.includes(p)));
    return idx >= 0 ? idx : fallbackIdx;
  };

  const queryIdx = findCol(['query', 'top queries', 'keyword'], 0);
  const clicksIdx = findCol(['clicks'], 1);
  const impIdx = findCol(['impressions'], 2);
  const ctrIdx = findCol(['ctr'], 3);
  const posIdx = findCol(['position'], 4);
  const pageIdx = findCol(['page', 'url'], 5);

  const now = new Date().toISOString();
  const signals: NormalizedSignal[] = [];

  for (const row of dataRows) {
    const query = row[queryIdx]?.trim();
    if (!query) continue;

    const clicks = toNumber(row[clicksIdx]);
    const impressions = toNumber(row[impIdx]);
    const ctr = toNumber(row[ctrIdx]);
    const position = toNumber(row[posIdx]);
    const existingUrl = row[pageIdx]?.trim() || '';
    const isQuestion = isQuestionQuery(query);

    signals.push({
      source_type: 'gsc',
      product_tag: productTag,
      external_id: `gsc-csv:${productTag}:${query.toLowerCase()}`,
      title_or_query: query,
      body_snippet: existingUrl
        ? `GSC mapped URL: ${existingUrl}`
        : 'Unmapped GSC search query',
      source_url:
        existingUrl ||
        `https://www.google.com/search?q=${encodeURIComponent(query)}`,
      intent_category: isQuestion ? 'question' : 'general',
      metrics: {
        clicks,
        impressions,
        ctr,
        position,
        isQuestion,
        ...(existingUrl ? { existingUrl } : {}),
      },
      ingested_at: now,
    });
  }

  return signals;
}

/**
 * Parses Google Ads Keyword Planner CSV exports (Keyword, Avg. monthly searches, Competition).
 */
export function parseKeywordPlannerCsv(
  csvText: string,
  productTag: ProductId = 'google-ads'
): NormalizedSignal[] {
  const rows = parseDelimitedRows(csvText);
  if (!rows.length) return [];

  // Keyword Planner CSVs sometimes start with 2 metadata lines before the header
  const headerIdx = rows.findIndex((r) =>
    r.some((c) => normalizeHeader(c).includes('keyword'))
  );
  const startIdx = headerIdx >= 0 ? headerIdx : 0;
  const headers = rows[startIdx].map(normalizeHeader);
  const hasHeader = headers.some((h) => h.includes('keyword'));
  const dataRows = hasHeader ? rows.slice(startIdx + 1) : rows;

  const kwIdx = hasHeader
    ? Math.max(
        0,
        headers.findIndex((h) => h.includes('keyword'))
      )
    : 0;
  const volIdx = hasHeader
    ? headers.findIndex(
        (h) => h.includes('monthly searches') || h.includes('volume')
      )
    : 1;
  const compIdx = hasHeader
    ? headers.findIndex((h) => h.includes('competition'))
    : 2;

  const now = new Date().toISOString();
  const signals: NormalizedSignal[] = [];

  for (const row of dataRows) {
    const keyword = row[kwIdx]?.trim();
    if (!keyword) continue;

    const searchVolume = volIdx >= 0 ? toNumber(row[volIdx]) : 0;
    const competition = compIdx >= 0 ? row[compIdx]?.trim() || 'Unknown' : 'Unknown';
    const isQuestion = isQuestionQuery(keyword);

    signals.push({
      source_type: 'keyword_planner',
      product_tag: productTag,
      external_id: `kp-csv:${productTag}:${keyword.toLowerCase()}`,
      title_or_query: keyword,
      body_snippet: `Keyword Planner avg. monthly searches: ${searchVolume.toLocaleString()} (${competition})`,
      source_url: `https://ads.google.com/aw/keywordplanner/ideas/new?q=${encodeURIComponent(
        keyword
      )}`,
      intent_category: isQuestion ? 'question' : 'general',
      metrics: {
        searchVolume,
        competition,
        isQuestion,
      },
      ingested_at: now,
    });
  }

  return signals;
}

/**
 * Parses Screaming Frog / Live Content Inventory CSV exports.
 */
export function parseInventoryCsv(
  csvText: string,
  productTag: ProductId = 'google-ads'
): NormalizedInventoryItem[] {
  const rows = parseDelimitedRows(csvText);
  if (!rows.length) return [];

  const headers = rows[0].map(normalizeHeader);
  const hasHeader = headers.some(
    (h) => h.includes('title') || h.includes('url') || h.includes('address')
  );
  const dataRows = hasHeader ? rows.slice(1) : rows;

  const titleIdx = hasHeader
    ? headers.findIndex((h) => h.includes('title'))
    : 0;
  const urlIdx = hasHeader
    ? headers.findIndex((h) => h.includes('url') || h.includes('address'))
    : 1;
  const h1Idx = hasHeader ? headers.findIndex((h) => h.includes('h1')) : -1;
  const modIdx = hasHeader
    ? headers.findIndex((h) => h.includes('modified') || h.includes('date'))
    : -1;

  const items: NormalizedInventoryItem[] = [];
  for (const row of dataRows) {
    const title = (titleIdx >= 0 ? row[titleIdx] : row[0])?.trim() || '';
    const url = (urlIdx >= 0 ? row[urlIdx] : row[1])?.trim() || '';
    if (!title && !url) continue;

    items.push({
      url: url || `https://support.google.com/search?q=${encodeURIComponent(title)}`,
      product_tag: productTag,
      page_title: title || url,
      meta_description: '',
      primary_h1: (h1Idx >= 0 ? row[h1Idx] : title)?.trim() || title,
      last_modified: modIdx >= 0 ? row[modIdx]?.trim() || undefined : undefined,
    });
  }
  return items;
}

/**
 * Parses Planned Content Roadmap ("Trix") CSV/TSV exports.
 */
export function parseRoadmapCsv(
  csvText: string,
  productTag: ProductId = 'google-ads'
): NormalizedRoadmapItem[] {
  const rows = parseDelimitedRows(csvText);
  if (!rows.length) return [];

  const headers = rows[0].map(normalizeHeader);
  const hasHeader = headers.some(
    (h) => h.includes('title') || h.includes('writer') || h.includes('status') || h.includes('stage')
  );
  const dataRows = hasHeader ? rows.slice(1) : rows;

  const titleIdx = hasHeader
    ? Math.max(
        0,
        headers.findIndex((h) => h.includes('title') || h.includes('topic'))
      )
    : 0;
  const kwIdx = hasHeader
    ? headers.findIndex((h) => h.includes('keyword'))
    : 1;
  const writerIdx = hasHeader
    ? headers.findIndex((h) => h.includes('writer') || h.includes('owner'))
    : 3;
  const stageIdx = hasHeader
    ? headers.findIndex((h) => h.includes('stage') || h.includes('status'))
    : -1;
  const dateIdx = hasHeader
    ? headers.findIndex((h) => h.includes('date') || h.includes('eta'))
    : -1;

  const items: NormalizedRoadmapItem[] = [];
  for (const row of dataRows) {
    const working_title = row[titleIdx]?.trim();
    if (!working_title) continue;

    items.push({
      working_title,
      target_product: productTag,
      target_keywords: kwIdx >= 0 ? row[kwIdx]?.trim() || '' : '',
      assigned_writer:
        writerIdx >= 0 ? row[writerIdx]?.trim() || 'Editorial Team' : 'Editorial Team',
      stage: stageIdx >= 0 ? row[stageIdx]?.trim() || 'Scheduled' : 'Scheduled',
      target_date: dateIdx >= 0 ? row[dateIdx]?.trim() || undefined : undefined,
    });
  }
  return items;
}
