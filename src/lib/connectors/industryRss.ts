import { ProductId } from '@/types';
import { getConnectorEnvConfig } from '../config';
import { ConnectorSyncResult, NormalizedSignal } from './types';

function cleanXmlText(input: string): string {
  return input
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function readTag(block: string, tag: string): string {
  const match = block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i'));
  return match ? cleanXmlText(match[1]) : '';
}

function readLink(block: string): string {
  const href = block.match(/<link[^>]+href=["']([^"']+)["'][^>]*\/?>/i);
  if (href?.[1]) return href[1];
  return readTag(block, 'link');
}

/**
 * Polls public RSS/Atom industry & competitor feeds (Section 4 & 6.2).
 */
export async function syncIndustryRss(options?: {
  feedUrls?: string[];
  limitPerFeed?: number;
  productTag?: ProductId;
}): Promise<ConnectorSyncResult> {
  const envCfg = getConnectorEnvConfig();
  const feedUrls = options?.feedUrls?.length
    ? options.feedUrls
    : envCfg.industryRssFeeds;
  const limit = options?.limitPerFeed ?? 10;

  if (!feedUrls.length) {
    return {
      source: 'industry_rss',
      status: 'skipped',
      recordsIngested: 0,
      signals: [],
      errorMessage: 'No industry RSS feeds configured (INDUSTRY_RSS_FEEDS).',
    };
  }

  const signals: NormalizedSignal[] = [];
  const errors: string[] = [];

  for (const feedUrl of feedUrls) {
    try {
      const res = await fetch(feedUrl, {
        headers: {
          'User-Agent': 'ContentIdeationEngine/1.0 (WPP Rough Prototype)',
          Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml',
        },
        signal: AbortSignal.timeout(8000),
      });

      if (!res.ok) {
        errors.push(`${feedUrl}: HTTP ${res.status}`);
        continue;
      }

      const xml = await res.text();
      const items =
        xml.match(/<item[\s\S]*?<\/item>/gi) ??
        xml.match(/<entry[\s\S]*?<\/entry>/gi) ??
        [];

      const domain = (() => {
        try {
          return new URL(feedUrl).hostname.replace(/^www\./, '');
        } catch {
          return feedUrl;
        }
      })();

      for (const item of items.slice(0, limit)) {
        const title = readTag(item, 'title');
        const link = readLink(item);
        const summary =
          readTag(item, 'description') || readTag(item, 'summary') || readTag(item, 'content');
        const pubDate =
          readTag(item, 'pubDate') || readTag(item, 'updated') || new Date().toISOString();

        if (!title || !link) continue;

        signals.push({
          source_type: 'industry_rss',
          product_tag: options?.productTag ?? 'google-ads',
          external_id: link,
          title_or_query: title,
          body_snippet: summary.slice(0, 320),
          source_url: link,
          intent_category: 'trend',
          metrics: { domain },
          ingested_at: pubDate,
        });
      }
    } catch (err) {
      errors.push(
        `${feedUrl}: ${err instanceof Error ? err.message : 'Fetch failed'}`
      );
    }
  }

  return {
    source: 'industry_rss',
    status: signals.length > 0 ? 'success' : errors.length > 0 ? 'error' : 'skipped',
    recordsIngested: signals.length,
    signals,
    errorMessage: errors.length ? errors.join('; ') : undefined,
  };
}
