'use client';

import React from 'react';
import {
  AlertTriangle,
  ExternalLink,
  Globe,
  HelpCircle,
  MessageSquareQuote,
  Search,
  Youtube,
} from 'lucide-react';
import { IdeaProvenance } from '@/types';

interface EvidenceDrawerProps {
  provenance: IdeaProvenance;
}

export function EvidenceDrawer({ provenance }: EvidenceDrawerProps) {
  const gscLowCtrWarning =
    provenance.gsc &&
    provenance.gsc.ctr < 1.0 &&
    provenance.gsc.impressions >= 10000;

  return (
    <div className="mt-4 rounded-xl border border-[#2D2D34] bg-[#0A0A0A]/80 p-4 space-y-4">
      <div className="flex items-center justify-between border-b border-[#2D2D34] pb-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#00E5FF]">
          Verified 100% Data Provenance
        </span>
        <span className="text-[11px] text-[#65656E]">
          Zero fabricated demand — traced to source streams
        </span>
      </div>

      {/* Google Search Console */}
      {provenance.gsc && (
        <div className="rounded-lg border border-[#2D2D34] bg-[#141416] p-3">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-white">
              <Search className="h-3.5 w-3.5 text-[#0055FF]" />
              <span>Google Search Console (GSC)</span>
            </div>
            {gscLowCtrWarning && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#F97316]/15 px-2 py-0.5 text-[10px] font-semibold text-[#F97316] border border-[#F97316]/30">
                <AlertTriangle className="h-3 w-3" />
                High Impression / Low CTR (&lt;1.0%)
              </span>
            )}
          </div>
          <p className="text-xs text-[#9E9EA7] mb-2">
            Query:{' '}
            <code className="rounded bg-[#1E1E22] px-1.5 py-0.5 text-white">
              {provenance.gsc.query}
            </code>
          </p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 text-xs">
            <div className="rounded bg-[#1E1E22] px-2.5 py-1.5">
              <div className="text-[10px] text-[#65656E]">Impressions</div>
              <div className="font-semibold text-white">
                {provenance.gsc.impressions.toLocaleString()}
              </div>
            </div>
            <div className="rounded bg-[#1E1E22] px-2.5 py-1.5">
              <div className="text-[10px] text-[#65656E]">Clicks</div>
              <div className="font-semibold text-white">
                {provenance.gsc.clicks.toLocaleString()}
              </div>
            </div>
            <div className="rounded bg-[#1E1E22] px-2.5 py-1.5">
              <div className="text-[10px] text-[#65656E]">CTR</div>
              <div
                className={`font-semibold ${
                  provenance.gsc.ctr < 1.0 ? 'text-[#F97316]' : 'text-[#10B981]'
                }`}
              >
                {provenance.gsc.ctr.toFixed(2)}%
              </div>
            </div>
            <div className="rounded bg-[#1E1E22] px-2.5 py-1.5">
              <div className="text-[10px] text-[#65656E]">Avg Position</div>
              <div className="font-semibold text-white">
                #{provenance.gsc.position.toFixed(1)}
              </div>
            </div>
          </div>
          {provenance.gsc.existingUrl && (
            <div className="mt-2 flex items-center gap-1.5 text-[11px] text-[#9E9EA7]">
              <ExternalLink className="h-3 w-3 text-[#65656E]" />
              <span className="truncate">
                Mapped URL: {provenance.gsc.existingUrl}
              </span>
            </div>
          )}
        </div>
      )}

      {/* Reddit Frustrations */}
      {provenance.reddit && provenance.reddit.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-white">
            <MessageSquareQuote className="h-3.5 w-3.5 text-[#F97316]" />
            <span>Reddit Practitioner Signals</span>
          </div>
          {provenance.reddit.map((item, idx) => (
            <div
              key={idx}
              className="rounded-lg border border-[#2D2D34] bg-[#141416] p-3 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                <span className="rounded bg-[#1E1E22] px-2 py-0.5 text-[11px] font-semibold text-[#00E5FF]">
                  {item.subreddit}
                </span>
                <span className="text-[11px] text-[#65656E]">
                  {item.score} upvotes • {item.comments} comments
                </span>
              </div>
              <div className="font-medium text-[#9E9EA7] mb-1">
                {item.postTitle}
              </div>
              <blockquote className="border-l-2 border-[#0055FF] pl-3 italic text-white/90">
                &ldquo;{item.quote}&rdquo;
              </blockquote>
            </div>
          ))}
        </div>
      )}

      {/* People Also Ask */}
      {provenance.paa && provenance.paa.length > 0 && (
        <div className="rounded-lg border border-[#2D2D34] bg-[#141416] p-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-white mb-2">
            <HelpCircle className="h-3.5 w-3.5 text-[#10B981]" />
            <span>Google &ldquo;People Also Ask&rdquo; (PAA)</span>
          </div>
          <ul className="space-y-1.5">
            {provenance.paa.map((question, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2 text-xs text-[#9E9EA7]"
              >
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#10B981]" />
                <span>{question}</span>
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
              className="rounded-lg border border-[#2D2D34] bg-[#141416] p-3 text-xs"
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                  <Youtube className="h-3.5 w-3.5 text-[#EF4444]" />
                  YouTube Comment
                </span>
                <span className="text-[11px] text-[#65656E]">
                  {yt.likes} likes
                </span>
              </div>
              <div className="text-[11px] text-[#65656E] mb-1 truncate">
                Video: {yt.videoTitle}
              </div>
              <p className="text-[#9E9EA7]">&ldquo;{yt.comment}&rdquo;</p>
            </div>
          ))}

          {provenance.competitor?.map((comp, idx) => (
            <div
              key={`comp-${idx}`}
              className="rounded-lg border border-[#2D2D34] bg-[#141416] p-3 text-xs"
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                  <Globe className="h-3.5 w-3.5 text-[#F59E0B]" />
                  Competitor Signal
                </span>
                <span className="text-[11px] text-[#00E5FF]">
                  {comp.domain}
                </span>
              </div>
              <div className="font-medium text-white/90 mb-1">{comp.title}</div>
              <p className="text-[#9E9EA7]">{comp.keyTakeaway}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
