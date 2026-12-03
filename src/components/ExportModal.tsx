'use client';

import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileSpreadsheet,
  FileText,
  ListChecks,
  X,
} from 'lucide-react';
import { BrandGuardrails, ContentIdeaCard } from '@/types';
import {
  generateCSV,
  generateClipboardSummary,
  generateMarkdownBrief,
  generateTSV,
} from '@/lib/exportUtils';

interface ExportModalProps {
  open: boolean;
  onClose: () => void;
  cards: ContentIdeaCard[];
  guardrails: BrandGuardrails;
}

type ExportTab = 'sheets' | 'markdown' | 'summary';

export function ExportModal({
  open,
  onClose,
  cards,
  guardrails,
}: ExportModalProps) {
  const [activeTab, setActiveTab] = useState<ExportTab>('sheets');
  const [copiedState, setCopiedState] = useState<string | null>(null);

  const csvContent = useMemo(() => generateCSV(cards), [cards]);
  const tsvContent = useMemo(() => generateTSV(cards), [cards]);
  const markdownContent = useMemo(
    () => generateMarkdownBrief(cards, guardrails),
    [cards, guardrails]
  );
  const summaryContent = useMemo(
    () => generateClipboardSummary(cards),
    [cards]
  );

  if (!open) return null;

  const triggerCopy = async (label: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedState(label);
      setTimeout(() => setCopiedState(null), 2200);
    } catch {
      // Fallback noop
    }
  };

  const triggerDownload = (filename: string, content: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#000050]/40 p-4 backdrop-blur-sm">
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#DFDFE6] bg-white shadow-2xl">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-[#ECECF2] px-6 py-4">
          <div>
            <h2 className="text-lg font-medium text-[#000050]">
              Sprint Export &amp; Roadmap Handoff
            </h2>
            <p className="text-xs text-[#595966]">
              {cards.length} shortlisted opportunity{' '}
              {cards.length === 1 ? 'card' : 'cards'} ready for production
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-[#DFDFE6] bg-[#F7F7F9] p-2 text-[#595966] hover:text-[#000050]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-[#ECECF2] bg-[#F7F7F9] px-6 py-3">
          <button
            type="button"
            onClick={() => setActiveTab('sheets')}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium transition-colors ${
              activeTab === 'sheets'
                ? 'bg-[#000050] text-white'
                : 'bg-white border border-[#DFDFE6] text-[#242433] hover:border-[#000050]'
            }`}
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            Google Sheets / CSV
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('markdown')}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium transition-colors ${
              activeTab === 'markdown'
                ? 'bg-[#000050] text-white'
                : 'bg-white border border-[#DFDFE6] text-[#242433] hover:border-[#000050]'
            }`}
          >
            <FileText className="h-3.5 w-3.5" />
            Notion / Markdown Briefs
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('summary')}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium transition-colors ${
              activeTab === 'summary'
                ? 'bg-[#000050] text-white'
                : 'bg-white border border-[#DFDFE6] text-[#242433] hover:border-[#000050]'
            }`}
          >
            <ListChecks className="h-3.5 w-3.5" />
            Executive Clipboard Summary
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {activeTab === 'sheets' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-[#595966]">
                  Ready-to-share matrix with Product, Pillar, Titles, Keywords,
                  Channels, and GSC/Reddit Evidence URLs.
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => triggerCopy('tsv', tsvContent)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#DFDFE6] bg-white px-3.5 py-2 text-xs font-medium text-[#000050] hover:border-[#000050]"
                  >
                    {copiedState === 'tsv' ? (
                      <Check className="h-3.5 w-3.5 text-[#059669]" />
                    ) : (
                      <Copy className="h-3.5 w-3.5 text-[#5465FF]" />
                    )}
                    {copiedState === 'tsv'
                      ? 'Copied for Sheets!'
                      : 'Copy TSV for Google Sheets'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      triggerDownload(
                        'wpp-sprint-roadmap.csv',
                        csvContent,
                        'text/csv;charset=utf-8;'
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#000050] px-4 py-2 text-xs font-medium text-white hover:bg-[#0A1E78]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download .CSV
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto rounded-xl border border-[#DFDFE6]">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F7F7F9] text-[11px] uppercase tracking-wider text-[#595966]">
                    <tr>
                      <th className="px-3 py-2.5">Product</th>
                      <th className="px-3 py-2.5">Title</th>
                      <th className="px-3 py-2.5">Status</th>
                      <th className="px-3 py-2.5">Channels</th>
                      <th className="px-3 py-2.5 text-right">Score</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ECECF2] bg-white">
                    {cards.map((c) => (
                      <tr key={c.id}>
                        <td className="px-3 py-2.5 font-medium text-[#5465FF] whitespace-nowrap">
                          {c.productId}
                        </td>
                        <td className="px-3 py-2.5 text-[#000050] font-medium">
                          {c.workingTitle}
                        </td>
                        <td className="px-3 py-2.5 text-[#595966] whitespace-nowrap">
                          {c.status}
                        </td>
                        <td className="px-3 py-2.5 text-[#595966]">
                          {c.selectedChannels.join(', ') || '—'}
                        </td>
                        <td className="px-3 py-2.5 text-right font-semibold text-[#000050]">
                          {c.priorityScore}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'markdown' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-[#595966]">
                  Single-page creative briefs with hooks, outlines, keywords,
                  provenance, and brand compliance guardrails.
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => triggerCopy('md', markdownContent)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#DFDFE6] bg-white px-3.5 py-2 text-xs font-medium text-[#000050] hover:border-[#000050]"
                  >
                    {copiedState === 'md' ? (
                      <Check className="h-3.5 w-3.5 text-[#059669]" />
                    ) : (
                      <Copy className="h-3.5 w-3.5 text-[#5465FF]" />
                    )}
                    {copiedState === 'md'
                      ? 'Markdown Copied!'
                      : 'Copy Markdown'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      triggerDownload(
                        'wpp-creative-briefs.md',
                        markdownContent,
                        'text/markdown;charset=utf-8;'
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#000050] px-4 py-2 text-xs font-medium text-white hover:bg-[#0A1E78]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download .MD
                  </button>
                </div>
              </div>
              <pre className="max-h-96 overflow-auto rounded-xl border border-[#DFDFE6] bg-[#F7F7F9] p-4 text-xs leading-relaxed text-[#242433] whitespace-pre-wrap">
                {markdownContent}
              </pre>
            </div>
          )}

          {activeTab === 'summary' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-[#595966]">
                  Ready to paste into Slack, Google Chat, or sprint standup
                  notes.
                </p>
                <button
                  type="button"
                  onClick={() => triggerCopy('summary', summaryContent)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#000050] px-4 py-2 text-xs font-medium text-white hover:bg-[#0A1E78]"
                >
                  {copiedState === 'summary' ? (
                    <Check className="h-3.5 w-3.5 text-[#B1FD43]" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {copiedState === 'summary'
                    ? 'Summary Copied!'
                    : 'Copy Executive Summary'}
                </button>
              </div>
              <pre className="max-h-96 overflow-auto rounded-xl border border-[#DFDFE6] bg-[#F7F7F9] p-4 text-xs leading-relaxed text-[#000050] whitespace-pre-wrap">
                {summaryContent}
              </pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
