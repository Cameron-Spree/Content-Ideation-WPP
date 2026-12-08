import { ProductId } from '@/types';
import { getConnectorEnvConfig } from '../config';
import { ConnectorSyncResult, NormalizedInventoryItem } from './types';

function extractTag(block: string, tag: string): string {
  const m = block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i'));
  return m ? m[1].trim() : '';
}

function slugToTitle(url: string): string {
  try {
    const pathname = new URL(url).pathname;
    const lastSegment = pathname.split('/').filter(Boolean).pop() ?? url;
    return lastSegment
      .replace(/[-_]+/g, ' ')
      .replace(/\.\w+$/, '')
      .replace(/\b\w/g, (c) => c.toUpperCase());
  } catch {
    return url;
  }
}

/**
 * Parses public XML sitemaps (<loc>, <lastmod>) to build Live Content Inventory
 * without needing Screaming Frog or paid crawlers (Section 4 & 6.2).
 */
export async function syncSitemap(options?: {
  sitemapUrls?: string[];
  limitPerSitemap?: number;
  productTag?: ProductId;
}): Promise<ConnectorSyncResult> {
  const envCfg = getConnectorEnvConfig();
  const sitemapUrls = options?.sitemapUrls?.length
    ? options.sitemapUrls
    : envCfg.clientSitemapUrls;
  const limit = options?.limitPerSitemap ?? 100;

  if (!sitemapUrls.length) {
    return {
      source: 'sitemap',
      status: 'skipped',
      recordsIngested: 0,
      inventory: [],
      errorMessage: 'No sitemap URLs configured (CLIENT_SITEMAP_URLS).',
    };
  }

  const inventory: NormalizedInventoryItem[] = [];
  const errors: string[] = [];

  for (const sitemapUrl of sitemapUrls) {
    try {
      const res = await fetch(sitemapUrl, {
        headers: {
          'User-Agent': 'ContentIdeationEngine/1.0 (WPP Rough Prototype)',
        },
        signal: AbortSignal.timeout(10000),
      });

      if (!res.ok) {
        errors.push(`${sitemapUrl}: HTTP ${res.status}`);
        continue;
      }

      const xml = await res.text();
      const urlBlocks = xml.match(/<url[\s\S]*?<\/url>/gi) ?? [];

      for (const block of urlBlocks.slice(0, limit)) {
        const loc = extractTag(block, 'loc');
        if (!loc) continue;
        const lastmod = extractTag(block, 'lastmod') || undefined;
        const title = slugToTitle(loc);

        inventory.push({
          url: loc,
          product_tag: options?.productTag ?? 'google-ads',
          page_title: title,
          meta_description: '',
          primary_h1: title,
          last_modified: lastmod,
        });
      }
    } catch (err) {
      errors.push(
        `${sitemapUrl}: ${err instanceof Error ? err.message : 'Fetch failed'}`
      );
    }
  }

  return {
    source: 'sitemap',
    status: inventory.length > 0 ? 'success' : errors.length > 0 ? 'error' : 'skipped',
    recordsIngested: inventory.length,
    inventory,
    errorMessage: errors.length ? errors.join('; ') : undefined,
  };
}
