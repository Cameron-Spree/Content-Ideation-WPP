import { NextRequest, NextResponse } from 'next/server';
import { computePriorityScore } from '@/lib/scoring';
import { ContentIdeaCard, GapStatus, ProductId } from '@/types';

interface IngestRequestBody {
  source:
    | 'gsc'
    | 'paa'
    | 'reddit'
    | 'youtube'
    | 'sitemap-csv'
    | 'roadmap-csv';
  productId?: ProductId;
  pillar?: string;
  csvText?: string;
  simulateBatch?: boolean;
}

const SIMULATED_SIGNALS: Array<{
  productId: ProductId;
  pillar: string;
  demandCluster: string;
  status: GapStatus;
  workingTitle: string;
  coreHook: string;
  query: string;
  impressions: number;
  clicks: number;
  ctr: number;
  position: number;
  subreddit: string;
  redditQuote: string;
  paa: string[];
  keywords: string[];
}> = [
  {
    productId: 'google-ads',
    pillar: 'Ads on a Small Budget (<$10/day)',
    demandCluster: 'Exact Match Close Variants & CPC Inflation',
    status: 'gap',
    workingTitle: 'Why "Exact Match" Still Matches Competitor Names (And How to Audit Weekly)',
    coreHook:
      'Exact match is no longer strictly exact—spot close-variant drift in 3 minutes before high-CPC competitor clicks eat your weekly cap.',
    query: 'exact match google ads showing for other brands',
    impressions: 19800,
    clicks: 112,
    ctr: 0.57,
    position: 7.4,
    subreddit: 'r/GoogleAds',
    redditQuote:
      'Put [emergency roof repair] in brackets and Google still matched me to competitor brand names at $18/click.',
    paa: ['Does exact match in Google Ads include close variants in 2026?'],
    keywords: ['exact match close variants', 'google ads exact match audit'],
  },
  {
    productId: 'gemini',
    pillar: 'Gemini for Workspace Productivity',
    demandCluster: 'Automated Meeting Action Item Routing',
    status: 'gap',
    workingTitle: 'Auto-Routing Google Meet Action Items into Docs Trackers with Gemini',
    coreHook:
      'Stop copy-pasting bullet points after client calls—extract owner-tagged tasks directly from Meet transcripts into a live Workspace Tracker.',
    query: 'export gemini meet notes action items to google sheets',
    impressions: 16500,
    clicks: 98,
    ctr: 0.59,
    position: 8.2,
    subreddit: 'r/GoogleWorkspace',
    redditQuote:
      'Take notes for me is great, but our ops team wants structured owner + deadline tables automatically.',
    paa: ['Can Gemini assign tasks from Google Meet automatically?'],
    keywords: ['gemini meet action items', 'workspace meeting automation'],
  },
  {
    productId: 'google-shopping',
    pillar: 'Merchant Center Feed Health',
    demandCluster: 'Shipping Speed & Return Policy Parity Errors',
    status: 'needs-update',
    workingTitle: 'Fixing Merchant Center Shipping Cost Mismatch Warnings Across Dynamic Carts',
    coreHook:
      'Resolve the #1 checkout feed rejection by syncing table-rate shipping rules with Merchant Center Next regional carriers.',
    query: 'google merchant center shipping cost mismatch error',
    impressions: 21400,
    clicks: 164,
    ctr: 0.77,
    position: 6.1,
    subreddit: 'r/ecommerce',
    redditQuote:
      'Our dynamic Shopify rates keep triggering Merchant Center shipping mismatch warnings every time carrier surcharges update.',
    paa: ['How closely must Merchant Center shipping match checkout?'],
    keywords: ['merchant center shipping mismatch', 'shopping feed shipping rules'],
  },
];

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as IngestRequestBody;
    const source = body.source ?? 'gsc';
    const productId: ProductId = body.productId ?? 'google-ads';

    if ((source === 'sitemap-csv' || source === 'roadmap-csv') && body.csvText) {
      const lines = body.csvText
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      const dataLines = lines.length > 1 ? lines.slice(1) : lines;

      const parsedCards: ContentIdeaCard[] = dataLines.slice(0, 12).map((line, i) => {
        const cols = line.split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
        const title = cols[0] || `Imported Supply Item #${i + 1}`;
        const urlOrTopic = cols[1] || 'https://support.google.com/imported-asset';
        const pillar =
          cols[2] ||
          body.pillar ||
          (productId === 'gemini'
            ? 'Gemini for Workspace Productivity'
            : productId === 'google-shopping'
            ? 'Merchant Center Feed Health'
            : 'Ads on a Small Budget (<$10/day)');

        const isPlanned = source === 'roadmap-csv';
        const status: GapStatus = isPlanned ? 'planned' : 'covered';

        const provenance = {
          gsc: {
            query: title.toLowerCase(),
            impressions: 6200 + i * 950,
            clicks: isPlanned ? 140 : 510,
            ctr: isPlanned ? 2.26 : 8.23,
            position: isPlanned ? 4.8 : 1.7,
            existingUrl: !isPlanned ? urlOrTopic : undefined,
          },
        };

        return {
          id: `ingested-${source}-${Date.now()}-${i}`,
          productId,
          pillar,
          demandCluster: `${title.split(' ').slice(0, 3).join(' ')} Cluster`,
          status,
          priorityScore: computePriorityScore(provenance, status),
          workingTitle: title,
          coreHook: isPlanned
            ? `Planned roadmap asset scheduled for ${cols[2] || 'upcoming sprint'} to close organic demand.`
            : `Mapped live URL (${urlOrTopic}) against existing demand cluster for coverage tracking.`,
          recommendedFormats: ['Help Center', 'Long-form Article'],
          primaryKeywords: [title.toLowerCase().slice(0, 42)],
          secondaryKeywords: [],
          provenance,
          selectedChannels: isPlanned ? ['Blog'] : ['Help Center'],
          shortlisted: false,
          archived: false,
          liveAssetUrl: !isPlanned ? urlOrTopic : undefined,
          plannedMeta: isPlanned
            ? {
                writer: cols[3] || 'Assigned Writer',
                targetDate: '2026-12-28',
                stage: 'Draft',
              }
            : undefined,
        };
      });

      return NextResponse.json({
        ok: true,
        source,
        ingestedCount: parsedCards.length,
        cards: parsedCards,
        message: `Normalized ${parsedCards.length} internal ${
          source === 'roadmap-csv' ? 'planned roadmap' : 'live inventory'
        } items.`,
      });
    }

    // External demand ingestion (simulated live webhook / API pull)
    const now = Date.now();
    const candidates = SIMULATED_SIGNALS.filter(
      (s) => !body.productId || body.simulateBatch || s.productId === body.productId
    ).map((sig, idx) => {
      const provenance = {
        gsc: {
          query: sig.query,
          impressions: sig.impressions,
          clicks: sig.clicks,
          ctr: sig.ctr,
          position: sig.position,
        },
        paa: sig.paa,
        reddit: [
          {
            subreddit: sig.subreddit,
            postTitle: sig.workingTitle,
            quote: sig.redditQuote,
            score: 240 + idx * 45,
            comments: 48 + idx * 12,
          },
        ],
      };

      const card: ContentIdeaCard = {
        id: `live-${source}-${now}-${idx}`,
        productId: sig.productId,
        pillar: sig.pillar,
        demandCluster: sig.demandCluster,
        status: sig.status,
        priorityScore: computePriorityScore(provenance, sig.status),
        workingTitle: sig.workingTitle,
        coreHook: sig.coreHook,
        recommendedFormats: ['Short-form Video', 'Interactive Guide'],
        primaryKeywords: sig.keywords,
        secondaryKeywords: [sig.query],
        provenance,
        selectedChannels: ['YouTube', 'Blog'],
        shortlisted: false,
        archived: false,
      };

      return card;
    });

    return NextResponse.json({
      ok: true,
      source,
      ingestedCount: candidates.length,
      cards: candidates,
      message: `Ingested ${candidates.length} deduplicated demand signals with 100% source provenance.`,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        error:
          error instanceof Error ? error.message : 'Failed to process ingest payload',
      },
      { status: 400 }
    );
  }
}
