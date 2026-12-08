import { ProductId } from '@/types';
import { getConnectorEnvConfig } from '../config';
import { ConnectorSyncResult, NormalizedSignal } from './types';

function decodeXmlEntities(input: string): string {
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

function extractTag(xml: string, tag: string): string {
  const match = xml.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i'));
  return match ? decodeXmlEntities(match[1]) : '';
}

function extractLinkHref(entryXml: string): string {
  const atomHref = entryXml.match(/<link[^>]+href=["']([^"']+)["'][^>]*\/?>/i);
  if (atomHref?.[1]) return atomHref[1];
  return extractTag(entryXml, 'link');
}

function inferProductFromSubreddit(subreddit: string): ProductId {
  const lower = subreddit.toLowerCase();
  if (lower.includes('workspace') || lower.includes('gemini') || lower.includes('bard')) {
    return 'gemini';
  }
  if (lower.includes('ecommerce') || lower.includes('shopify') || lower.includes('shopping')) {
    return 'google-shopping';
  }
  return 'google-ads';
}

/**
 * Fetches public subreddit Atom/RSS feeds (Section 4 & 6.2):
 * https://www.reddit.com/r/<subreddit>/top/.rss?t=week
 * Zero API keys or OAuth approvals required.
 */
export async function syncRedditRss(options?: {
  subreddits?: string[];
  limitPerSub?: number;
  productTag?: ProductId;
}): Promise<ConnectorSyncResult> {
  const envCfg = getConnectorEnvConfig();
  const subreddits = options?.subreddits?.length
    ? options.subreddits
    : envCfg.redditSubreddits;
  const limit = options?.limitPerSub ?? 8;

  if (!subreddits.length) {
    return {
      source: 'reddit_rss',
      status: 'skipped',
      recordsIngested: 0,
      signals: [],
      errorMessage: 'No subreddits configured (REDDIT_SUBREDDITS).',
    };
  }

  const signals: NormalizedSignal[] = [];
  const errors: string[] = [];

  for (const rawSub of subreddits) {
    const subreddit = rawSub.replace(/^r\//i, '').trim();
    const url = `https://www.reddit.com/r/${encodeURIComponent(subreddit)}/top/.rss?t=week`;

    try {
      const res = await fetch(url, {
        headers: {
          'User-Agent': 'ContentIdeationEngine/1.0 (WPP Rough Prototype)',
          Accept: 'application/atom+xml, application/rss+xml, application/xml',
        },
        signal: AbortSignal.timeout(8000),
      });

      if (!res.ok) {
        errors.push(`r/${subreddit}: HTTP ${res.status}`);
        continue;
      }

      const xml = await res.text();
      const entries = xml.match(/<entry[\s\S]*?<\/entry>/gi) ?? [];

      for (const entry of entries.slice(0, limit)) {
        const title = extractTag(entry, 'title');
        const link = extractLinkHref(entry);
        const content = extractTag(entry, 'content');
        const id = extractTag(entry, 'id') || link || `${subreddit}-${title}`;
        const updated = extractTag(entry, 'updated') || new Date().toISOString();

        if (!title || !link) continue;

        signals.push({
          source_type: 'reddit_rss',
          product_tag: options?.productTag ?? inferProductFromSubreddit(subreddit),
          external_id: id,
          title_or_query: title,
          body_snippet: content.slice(0, 320),
          source_url: link,
          intent_category: 'friction',
          metrics: {
            subreddit: `r/${subreddit}`,
          },
          ingested_at: updated,
        });
      }
    } catch (err) {
      errors.push(
        `r/${subreddit}: ${err instanceof Error ? err.message : 'Fetch failed'}`
      );
    }
  }

  return {
    source: 'reddit_rss',
    status: signals.length > 0 ? 'success' : errors.length > 0 ? 'error' : 'skipped',
    recordsIngested: signals.length,
    signals,
    errorMessage: errors.length ? errors.join('; ') : undefined,
  };
}
