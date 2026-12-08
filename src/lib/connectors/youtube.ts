import { ProductId } from '@/types';
import { getConnectorEnvConfig } from '../config';
import { ConnectorSyncResult, NormalizedSignal } from './types';

interface YouTubeCommentItem {
  id: string;
  snippet?: {
    topLevelComment?: {
      snippet?: {
        textDisplay?: string;
        textOriginal?: string;
        likeCount?: number;
        publishedAt?: string;
      };
    };
  };
}

/**
 * Fetches top practitioner comments from curated YouTube seed video IDs
 * using YouTube Data API v3 commentThreads.list (1 quota unit/call, Section 5).
 */
export async function syncYouTubeComments(options?: {
  videoIds?: string[];
  productTag?: ProductId;
  maxResultsPerVideo?: number;
}): Promise<ConnectorSyncResult> {
  const apiKey = process.env.YOUTUBE_API_KEY;
  if (!apiKey) {
    return {
      source: 'youtube',
      status: 'skipped',
      recordsIngested: 0,
      signals: [],
      errorMessage: 'YOUTUBE_API_KEY not configured yet.',
    };
  }

  const envCfg = getConnectorEnvConfig();
  const videoIds = options?.videoIds?.length
    ? options.videoIds
    : envCfg.youtubeSeedIds;

  if (!videoIds.length) {
    return {
      source: 'youtube',
      status: 'skipped',
      recordsIngested: 0,
      signals: [],
      errorMessage: 'No seed video IDs configured (YOUTUBE_SEED_VIDEO_OR_CHANNEL_IDS).',
    };
  }

  const signals: NormalizedSignal[] = [];
  const errors: string[] = [];
  const maxResults = options?.maxResultsPerVideo ?? 10;

  for (const videoId of videoIds) {
    try {
      const endpoint = `https://www.googleapis.com/youtube/v3/commentThreads?part=snippet&order=relevance&maxResults=${maxResults}&videoId=${encodeURIComponent(
        videoId
      )}&key=${encodeURIComponent(apiKey)}`;

      const res = await fetch(endpoint, { signal: AbortSignal.timeout(8000) });
      if (!res.ok) {
        errors.push(`Video ${videoId}: HTTP ${res.status}`);
        continue;
      }

      const data = (await res.json()) as { items?: YouTubeCommentItem[] };
      for (const item of data.items ?? []) {
        const snippet = item.snippet?.topLevelComment?.snippet;
        const text = snippet?.textOriginal || snippet?.textDisplay || '';
        if (!text) continue;

        signals.push({
          source_type: 'youtube',
          product_tag: options?.productTag ?? 'google-ads',
          external_id: `yt:${videoId}:${item.id}`,
          title_or_query: text.slice(0, 110),
          body_snippet: text.slice(0, 320),
          source_url: `https://www.youtube.com/watch?v=${videoId}&lc=${item.id}`,
          intent_category: 'friction',
          metrics: {
            likeCount: snippet?.likeCount ?? 0,
            videoId,
          },
          ingested_at: snippet?.publishedAt || new Date().toISOString(),
        });
      }
    } catch (err) {
      errors.push(
        `Video ${videoId}: ${err instanceof Error ? err.message : 'Fetch failed'}`
      );
    }
  }

  return {
    source: 'youtube',
    status: signals.length > 0 ? 'success' : errors.length > 0 ? 'error' : 'skipped',
    recordsIngested: signals.length,
    signals,
    errorMessage: errors.length ? errors.join('; ') : undefined,
  };
}
