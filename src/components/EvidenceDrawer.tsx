'use client';

import React from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ExternalLink,
  Globe,
  HelpCircle,
  MessageSquareQuote,
  Search,
  Youtube,
} from 'lucide-react';
import { formatSignalAge } from '@/lib/scoring';
import { IdeaProvenance, ScoreBreakdown } from '@/types';

interface EvidenceDrawerProps {
  provenance: IdeaProvenance;
  scoreBreakdown?: ScoreBreakdown;
}

export function EvidenceDrawer({ provenance, scoreBreakdown }: EvidenceDrawerProps) {
  const gscLowCtrWarning =
    provenance.gsc &&
    provenance.gsc.ctr < 1.0 &&
    provenance.gsc.impressions >= 10000;

  return (
    <div className="mt-4 rounded-xl border border-[#DFDFE6] bg-[#F7F7F9] p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DFDFE6] pb-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#000050]">
          Verified 100% Data Provenance
        </span>
        <Link
          href="/pipeline"
          className="text-[11px] font-medium text-[#5465FF] hover:underline"
        >
          Inspect all raw crawler signals →
        </Link>
      </div>

      {scoreBreakdown && (
        <div className="rounded-lg border border-[#DFDFE6] bg-white p-3">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#000050]">
              Priority Score Breakdown ({scoreBreakdown.total}/100)
            </span>
            {scoreBreakdown.plannedSuppressed && (
              <span className="rounded-full bg-[#FFFBEB] px-2 py-0.5 text-[10px] font-semibold text-[#B45309] border border-[#FDE68A]">
                Planned Roadmap Suppression Applied
              </span>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5 text-[11px]">
            <div className="rounded bg-[#F7F7F9] px-2 py-1.5 border border-[#ECECF2]">
              <div className="text-[10px] text-[#595966]">Search Demand</div>
              <div className="font-semibold text-[#000050]">
                {scoreBreakdown.searchDemand}/30
              </div>
            </div>
            <div className="rounded bg-[#F7F7F9] px-2 py-1.5 border border-[#ECECF2]">
              <div className="text-[10px] text-[#595966]">Opportunity Gap</div>
              <div className="font-semibold text-[#000050]">
                {scoreBreakdown.opportunityGap}/25
              </div>
            </div>
            <div className="rounded bg-[#F7F7F9] px-2 py-1.5 border border-[#ECECF2]">
              <div className="text-[10px] text-[#595966]">Community</div>
              <div className="font-semibold text-[#000050]">
                {scoreBreakdown.communityFriction}/20
              </div>
            </div>
            <div className="rounded bg-[#F7F7F9] px-2 py-1.5 border border-[#ECECF2]">
              <div className="text-[10px] text-[#595966]">Competitive</div>
              <div className="font-semibold text-[#000050]">
                {scoreBreakdown.competitiveSignal}/15
              </div>
            </div>
            <div className="rounded bg-[#F7F7F9] px-2 py-1.5 border border-[#ECECF2]">
              <div className="text-[10px] text-[#595966]">Strategic</div>
              <div className="font-semibold text-[#000050]">
                {scoreBreakdown.strategicPriority}/10
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Google Search Console */}
      {provenance.gsc && (
        <div className="rounded-lg border border-[#DFDFE6] bg-white p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#000050]">
              <Search className="h-3.5 w-3.5 text-[#5465FF]" />
              <span>Google Search Console (GSC)</span>
            </div>
            <div className="flex items-center gap-2">
              {gscLowCtrWarning && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#FFEDD5] px-2.5 py-0.5 text-[10px] font-semibold text-[#C2410C] border border-[#FED7AA]">
                  <AlertTriangle className="h-3 w-3" />
                  High Impression / Low CTR (&lt;1.0%)
                </span>
              )}
              <a
                href={`https://www.google.com/search?q=${encodeURIComponent(
                  provenance.gsc.query
                )}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[#5465FF] hover:underline"
              >
                <span>Inspect SERP</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>
          <p className="text-xs text-[#595966] mb-2.5">
            Query:{' '}
            <code className="rounded bg-[#F0F0F0] px-1.5 py-0.5 text-[#000050] font-medium">
              {provenance.gsc.query}
            </code>
          </p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 text-xs">
            <div className="rounded-md bg-[#F7F7F9] px-2.5 py-1.5 border border-[#ECECF2]">
              <div className="text-[10px] text-[#595966]">Impressions</div>
              <div className="font-semibold text-[#000050]">
                {provenance.gsc.impressions.toLocaleString()}
              </div>
            </div>
            <div className="rounded-md bg-[#F7F7F9] px-2.5 py-1.5 border border-[#ECECF2]">
              <div className="text-[10px] text-[#595966]">Clicks</div>
              <div className="font-semibold text-[#000050]">
                {provenance.gsc.clicks.toLocaleString()}
              </div>
            </div>
            <div className="rounded-md bg-[#F7F7F9] px-2.5 py-1.5 border border-[#ECECF2]">
              <div className="text-[10px] text-[#595966]">CTR</div>
              <div
                className={`font-semibold ${
                  provenance.gsc.ctr < 1.0
                    ? 'text-[#EA580C]'
                    : 'text-[#059669]'
                }`}
              >
                {provenance.gsc.ctr.toFixed(2)}%
              </div>
            </div>
            <div className="rounded-md bg-[#F7F7F9] px-2.5 py-1.5 border border-[#ECECF2]">
              <div className="text-[10px] text-[#595966]">Avg Position</div>
              <div className="font-semibold text-[#000050]">
                #{provenance.gsc.position.toFixed(1)}
              </div>
            </div>
          </div>
          {provenance.gsc.existingUrl && (
            <div className="mt-2.5 flex items-center gap-1.5 text-[11px] text-[#595966]">
              <ExternalLink className="h-3 w-3 text-[#5465FF]" />
              <span>Mapped URL:</span>
              <a
                href={provenance.gsc.existingUrl}
                target="_blank"
                rel="noreferrer"
                className="truncate font-medium text-[#5465FF] hover:underline"
              >
                {provenance.gsc.existingUrl}
              </a>
            </div>
          )}
        </div>
      )}

      {/* Reddit Frustrations */}
      {provenance.reddit && provenance.reddit.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#000050]">
            <MessageSquareQuote className="h-3.5 w-3.5 text-[#EA580C]" />
            <span>Reddit Practitioner Signals</span>
          </div>
          {provenance.reddit.map((item, idx) => {
            const href =
              item.threadUrl ??
              `https://www.reddit.com/${item.subreddit}/search/?q=${encodeURIComponent(
                item.postTitle
              )}`;
            return (
              <div
                key={idx}
                className="rounded-lg border border-[#DFDFE6] bg-white p-3.5 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-[#F0F0F0] px-2.5 py-0.5 text-[11px] font-semibold text-[#000050]">
                      {item.subreddit}
                    </span>
                    {(() => {
                      const age = formatSignalAge(item.publishedAt);
                      return age ? (
                        <span
                          title={`Published: ${age.fullDate}`}
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${age.badgeClasses}`}
                        >
                          {age.label}
                        </span>
                      ) : null;
                    })()}
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-[11px] text-[#595966]">
                      {item.score} upvotes • {item.comments} comments
                    </span>
                    <a
                      href={href}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#5465FF] hover:underline"
                    >
                      <span>Open Thread</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
                <div className="font-medium text-[#242433] mb-1">
                  {item.postTitle}
                </div>
                <blockquote className="border-l-2 border-[#000050] pl-3 italic text-[#242433]">
                  &ldquo;{item.quote}&rdquo;
                </blockquote>
              </div>
            );
          })}
        </div>
      )}

      {/* People Also Ask */}
      {provenance.paa && provenance.paa.length > 0 && (
        <div className="rounded-lg border border-[#DFDFE6] bg-white p-3.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#000050] mb-2">
            <HelpCircle className="h-3.5 w-3.5 text-[#059669]" />
            <span>Google &ldquo;People Also Ask&rdquo; (PAA)</span>
          </div>
          <ul className="space-y-1.5">
            {provenance.paa.map((question, idx) => (
              <li
                key={idx}
                className="flex items-start justify-between gap-2 text-xs text-[#242433]"
              >
                <div className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#059669]" />
                  <span>{question}</span>
                </div>
                <a
                  href={`https://www.google.com/search?q=${encodeURIComponent(
                    question
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="shrink-0 text-[11px] text-[#5465FF] hover:underline"
                >
                  SERP ↗
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* YouTube Comments & Competitor Gaps */}
      {((provenance.youtube && provenance.youtube.length > 0) ||
        (provenance.competitor && provenance.competitor.length > 0)) && (
        <div className="grid gap-3 sm:grid-cols-2">
          {provenance.youtube?.map((yt, idx) => (
            <div
              key={`yt-${idx}`}
              className="rounded-lg border border-[#DFDFE6] bg-white p-3.5 text-xs"
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#000050]">
                  <Youtube className="h-3.5 w-3.5 text-[#DC2626]" />
                  YouTube Comment
                </span>
                <a
                  href={
                    yt.videoUrl ??
                    `https://www.youtube.com/results?search_query=${encodeURIComponent(
                      yt.videoTitle
                    )}`
                  }
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[#5465FF] hover:underline"
                >
                  <span>Watch ({yt.likes} likes)</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
              <div className="text-[11px] text-[#595966] mb-1 truncate">
                Video: {yt.videoTitle}
              </div>
              <p className="text-[#242433]">&ldquo;{yt.comment}&rdquo;</p>
            </div>
          ))}

          {provenance.competitor?.map((comp, idx) => (
            <div
              key={`comp-${idx}`}
              className="rounded-lg border border-[#DFDFE6] bg-white p-3.5 text-xs"
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#000050]">
                  <Globe className="h-3.5 w-3.5 text-[#D97706]" />
                  Competitor Signal
                </span>
                <a
                  href={comp.articleUrl ?? `https://${comp.domain}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[#5465FF] hover:underline"
                >
                  <span>{comp.domain}</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
              <div className="font-medium text-[#000050] mb-1">{comp.title}</div>
              <p className="text-[#595966]">{comp.keyTakeaway}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
