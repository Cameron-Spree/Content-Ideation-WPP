import { BrandGuardrails, ContentIdeaCard, ProductId } from '@/types';
import { formatImpressions } from './scoring';

const PRODUCT_NAMES: Record<ProductId, string> = {
  'google-ads': 'Google Ads',
  gemini: 'Gemini',
  'google-shopping': 'Google Shopping',
};

const STATUS_LABELS: Record<ContentIdeaCard['status'], string> = {
  covered: 'Covered',
  planned: 'Planned',
  gap: 'Content Gap',
  'needs-update': 'Needs Update',
};

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function summarizeProvenance(card: ContentIdeaCard): string {
  const parts: string[] = [];
  if (card.provenance.gsc) {
    parts.push(
      `GSC "${card.provenance.gsc.query}" (${card.provenance.gsc.impressions.toLocaleString()} imp, ${card.provenance.gsc.ctr}% CTR)`
    );
  }
  if (card.provenance.reddit?.length) {
    const r = card.provenance.reddit[0];
    parts.push(`${r.subreddit} (${r.score} upvotes): "${r.quote}"`);
  }
  if (card.provenance.paa?.length) {
    parts.push(`PAA: "${card.provenance.paa[0]}"`);
  }
  return parts.join(' | ');
}

export function generateCSV(cards: ContentIdeaCard[]): string {
  const headers = [
    'ID',
    'Product',
    'Strategic Pillar',
    'Demand Cluster',
    'Gap Status',
    'Priority Score',
    'Working Title',
    'Core Hook',
    'Selected Channels',
    'Recommended Formats',
    'Primary Keywords',
    'Secondary Keywords',
    'GSC Query',
    'GSC Impressions',
    'GSC CTR (%)',
    'Evidence Summary',
  ];

  const rows = cards.map((card) => [
    card.id,
    PRODUCT_NAMES[card.productId],
    card.pillar,
    card.demandCluster,
    STATUS_LABELS[card.status],
    card.priorityScore,
    card.workingTitle,
    card.coreHook,
    card.selectedChannels.join('; '),
    card.recommendedFormats.join('; '),
    card.primaryKeywords.join('; '),
    card.secondaryKeywords.join('; '),
    card.provenance.gsc?.query ?? '',
    card.provenance.gsc?.impressions ?? 0,
    card.provenance.gsc?.ctr ?? '',
    summarizeProvenance(card),
  ]);

  return [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ].join('\n');
}

export function generateTSV(cards: ContentIdeaCard[]): string {
  const headers = [
    'Product',
    'Pillar',
    'Demand Cluster',
    'Status',
    'Priority',
    'Working Title',
    'Core Hook',
    'Channels',
    'Primary Keywords',
    'GSC Impressions',
    'Evidence Summary',
  ];

  const clean = (v: string | number) =>
    String(v ?? '').replace(/[\t\n\r]+/g, ' ');

  const rows = cards.map((card) =>
    [
      PRODUCT_NAMES[card.productId],
      card.pillar,
      card.demandCluster,
      STATUS_LABELS[card.status],
      card.priorityScore,
      card.workingTitle,
      card.coreHook,
      card.selectedChannels.join(', '),
      card.primaryKeywords.join(', '),
      card.provenance.gsc?.impressions ?? 0,
      summarizeProvenance(card),
    ]
      .map(clean)
      .join('\t')
  );

  return [headers.join('\t'), ...rows].join('\n');
}

export function generateMarkdownBrief(
  cards: ContentIdeaCard[],
  guardrails?: BrandGuardrails
): string {
  const totalImpressions = cards.reduce(
    (sum, c) => sum + (c.provenance.gsc?.impressions ?? 0),
    0
  );

  const lines: string[] = [
    '# WPP Content Ideation Engine — Creative Sprint Briefs',
    '',
    `> **Sprint Scope:** ${cards.length} Shortlisted Opportunity Cards | **Addressable GSC Impressions:** ${totalImpressions.toLocaleString()}/mo`,
    '',
  ];

  if (guardrails) {
    lines.push('## Brand & Compliance Guardrails');
    lines.push(
      `- **Approved Pillars:** ${guardrails.approvedMessagingPillars.join(' • ')}`
    );
    lines.push(
      `- **Forbidden Terminology:** ${guardrails.forbiddenTerminology.join(', ')}`
    );
    lines.push(`- **Compliance Notes:** ${guardrails.complianceNotes}`);
    lines.push('');
  }

  lines.push('---', '');

  cards.forEach((card, idx) => {
    lines.push(`## ${idx + 1}. ${card.workingTitle}`);
    lines.push(
      `**Product:** ${PRODUCT_NAMES[card.productId]} | **Pillar:** ${card.pillar} | **Cluster:** ${card.demandCluster}`
    );
    lines.push(
      `**Status:** ${STATUS_LABELS[card.status]} | **Priority Score:** ${card.priorityScore}/100 | **Channels:** ${
        card.selectedChannels.length ? card.selectedChannels.join(', ') : 'TBD'
      }`
    );
    lines.push('');
    lines.push(`### Core Creative Hook`);
    lines.push(card.coreHook);
    lines.push('');
    lines.push(`### Target SEO & Format Specs`);
    lines.push(`- **Formats:** ${card.recommendedFormats.join(', ')}`);
    lines.push(`- **Primary Keywords:** \`${card.primaryKeywords.join('`, `')}\``);
    if (card.secondaryKeywords.length) {
      lines.push(
        `- **Secondary Keywords:** \`${card.secondaryKeywords.join('`, `')}\``
      );
    }
    lines.push('');
    lines.push('### Suggested Content Outline');
    lines.push(
      `1. **Hook & Pain Validation (0:00–0:20):** Address exact user friction surfaced in ${
        card.provenance.reddit?.[0]?.subreddit ?? 'search demand'
      }.`
    );
    lines.push(
      `2. **Step-by-Step Resolution:** Walk through ${card.primaryKeywords[0] ?? card.demandCluster} with live UI screenshots.`
    );
    if (card.provenance.paa?.length) {
      lines.push(
        `3. **FAQ Rapid-Fire:** Answer "${card.provenance.paa[0]}" directly for featured snippet capture.`
      );
    }
    lines.push('');
    lines.push('### Verified Data Provenance');
    if (card.provenance.gsc) {
      lines.push(
        `- **GSC:** \`${card.provenance.gsc.query}\` — ${card.provenance.gsc.impressions.toLocaleString()} impressions, ${card.provenance.gsc.clicks.toLocaleString()} clicks (${card.provenance.gsc.ctr}% CTR, Pos ${card.provenance.gsc.position})`
      );
    }
    card.provenance.reddit?.forEach((r) => {
      lines.push(
        `- **Reddit (${r.subreddit}, ${r.score} pts):** "${r.quote}"`
      );
    });
    card.provenance.paa?.forEach((q) => {
      lines.push(`- **PAA:** "${q}"`);
    });
    card.provenance.youtube?.forEach((y) => {
      lines.push(`- **YouTube (${y.likes} likes):** "${y.comment}"`);
    });
    lines.push('', '---', '');
  });

  return lines.join('\n');
}

export function generateClipboardSummary(cards: ContentIdeaCard[]): string {
  const gaps = cards.filter((c) => c.status === 'gap').length;
  const updates = cards.filter((c) => c.status === 'needs-update').length;
  const totalImpressions = cards.reduce(
    (sum, c) => sum + (c.provenance.gsc?.impressions ?? 0),
    0
  );

  const byProduct = (Object.keys(PRODUCT_NAMES) as ProductId[])
    .map((pid) => {
      const subset = cards.filter((c) => c.productId === pid);
      if (!subset.length) return null;
      return `${PRODUCT_NAMES[pid]} (${subset.length})`;
    })
    .filter(Boolean)
    .join(', ');

  const bullets = cards
    .slice(0, 12)
    .map((c, idx) => {
      const imp = c.provenance.gsc
        ? ` — ${formatImpressions(c.provenance.gsc.impressions)} GSC imp`
        : '';
      const ch = c.selectedChannels.length
        ? ` [${c.selectedChannels.join('/')}]`
        : '';
      return `${idx + 1}. [${PRODUCT_NAMES[c.productId]}] ${c.workingTitle}${ch} (Score ${c.priorityScore}${imp})`;
    })
    .join('\n');

  return [
    `WPP Content Ideation Sprint Summary: ${cards.length} Opportunities Shortlisted (${gaps} Content Gaps, ${updates} Refresh Candidates) | ${formatImpressions(totalImpressions)} Monthly GSC Impressions`,
    `Product Mix: ${byProduct || 'None'}`,
    '',
    bullets,
  ].join('\n');
}
