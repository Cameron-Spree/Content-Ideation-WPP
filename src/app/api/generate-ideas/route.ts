import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';
import { AlternateHook, BrandGuardrails, ContentIdeaCard } from '@/types';

interface GenerateIdeasBody {
  card: ContentIdeaCard;
  guardrails?: BrandGuardrails;
}

function buildDeterministicAlternates(card: ContentIdeaCard): AlternateHook[] {
  const primaryKw = card.primaryKeywords[0] ?? card.demandCluster;
  const redditQuote = card.provenance.reddit?.[0]?.quote;
  const subreddit = card.provenance.reddit?.[0]?.subreddit ?? 'practitioner forums';
  const gscImp = card.provenance.gsc?.impressions
    ? `${card.provenance.gsc.impressions.toLocaleString()} monthly searches`
    : 'high search demand';

  return [
    {
      angle: 'Contrarian Angle',
      title: `Stop Making This Default Mistake with ${primaryKw}`,
      hook: redditQuote
        ? `Why default settings fail real teams (${subreddit} users keep hitting "${redditQuote.slice(0, 72)}...")—flip these 2 controls first.`
        : `Most guides repeat outdated defaults for ${card.demandCluster}. Here is the counter-intuitive setup backed by ${gscImp}.`,
    },
    {
      angle: 'Beginner Walkthrough',
      title: `${card.demandCluster}: The Zero-Jargon 5-Minute Walkthrough`,
      hook: `New to ${card.pillar}? Follow this exact click-by-click screen walkthrough to ship ${primaryKw} cleanly on your first try.`,
    },
    {
      angle: 'Actionable Checklist',
      title: `The 7-Point ${card.demandCluster} Pre-Launch Audit`,
      hook: `Use this printable QA checklist before spending another dollar—covers ${
        card.provenance.paa?.[0] ?? primaryKw
      } with zero guesswork.`,
    },
  ];
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as GenerateIdeasBody;
    const { card, guardrails } = body;

    if (!card || !card.workingTitle) {
      return NextResponse.json(
        { ok: false, error: 'Missing ContentIdeaCard payload' },
        { status: 400 }
      );
    }

    const apiKey = process.env.OPENAI_API_KEY;
    const hasRealKey =
      Boolean(apiKey) && !apiKey?.includes('your_openai_api_key');

    if (!hasRealKey) {
      const alternates = buildDeterministicAlternates(card);
      return NextResponse.json({
        ok: true,
        provider: 'context-synthesizer',
        alternates,
      });
    }

    try {
      const openai = new OpenAI({ apiKey });
      const completion = await openai.chat.completions.create({
        model: 'gpt-4o-mini',
        response_format: { type: 'json_object' },
        temperature: 0.7,
        messages: [
          {
            role: 'system',
            content: `You are a senior WPP content strategist. Keep source provenance strictly accurate.
${
  guardrails
    ? `Forbidden terms: ${guardrails.forbiddenTerminology.join(', ')}. Compliance: ${guardrails.complianceNotes}`
    : ''
}
Return JSON with key "alternates" containing an array of exactly 3 objects: { "angle": "Contrarian Angle" | "Beginner Walkthrough" | "Actionable Checklist", "title": string, "hook": string (1-2 crisp sentences) }.`,
          },
          {
            role: 'user',
            content: JSON.stringify({
              product: card.productId,
              pillar: card.pillar,
              demandCluster: card.demandCluster,
              currentTitle: card.workingTitle,
              currentHook: card.coreHook,
              primaryKeywords: card.primaryKeywords,
              provenance: card.provenance,
            }),
          },
        ],
      });

      const raw = completion.choices[0]?.message?.content;
      if (raw) {
        const parsed = JSON.parse(raw) as { alternates?: AlternateHook[] };
        if (Array.isArray(parsed.alternates) && parsed.alternates.length > 0) {
          return NextResponse.json({
            ok: true,
            provider: 'openai-gpt-4o-mini',
            alternates: parsed.alternates.slice(0, 3),
          });
        }
      }
    } catch {
      // Fallback cleanly to deterministic context synthesizer if external API call fails
    }

    return NextResponse.json({
      ok: true,
      provider: 'context-synthesizer-fallback',
      alternates: buildDeterministicAlternates(card),
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        error:
          error instanceof Error
            ? error.message
            : 'Failed to generate alternate creative hooks',
      },
      { status: 400 }
    );
  }
}
