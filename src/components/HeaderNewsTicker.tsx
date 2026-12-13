import React, { useMemo, useState } from 'react';
import { Newspaper, Pause, Play } from 'lucide-react';
import {
  GamePhase,
  NewsHeadlineItem,
  TermHistoryEntry,
  WorkspaceTab,
} from '../types/game';
import { formatMonthCalendar } from '../data/historicalPresidents';

interface HeaderNewsTickerProps {
  phase: GamePhase;
  history: TermHistoryEntry[];
  newsFeed: NewsHeadlineItem[];
  startingYear?: number;
  onSelectTab: (tab: WorkspaceTab) => void;
}

interface DeskHeadlineSnippet {
  id: string;
  tag: string;
  headline: string;
  snippet: string;
  tone: 'positive' | 'neutral' | 'critical';
  clickable: boolean;
}

const HISTORICAL_ARCHIVE_SNIPPETS: DeskHeadlineSnippet[] = [
  {
    id: 'arch-1972',
    tag: '1972 · AP Wire',
    headline: 'Nixon Arrives in Beijing for Historic Talks',
    snippet: 'Diplomats weigh strategic realignment and arms control.',
    tone: 'neutral',
    clickable: false,
  },
  {
    id: 'arch-1981',
    tag: '1981 · WSJ Desk',
    headline: 'White House Pushes Sweeping Tax & Monetary Tightening',
    snippet: 'Treasury and Fed coordinate to break stagflation.',
    tone: 'neutral',
    clickable: false,
  },
  {
    id: 'arch-1993',
    tag: '1993 · Washington Chronicle',
    headline: 'Trade Accord & Deficit Reduction Package Clear Congress',
    snippet: 'Markets rally as bipartisan coalition backs budget framework.',
    tone: 'positive',
    clickable: false,
  },
  {
    id: 'arch-2009',
    tag: '2009 · Reuters',
    headline: 'Emergency Stimulus & Bank Stress Tests Launched',
    snippet: 'Administration races to stabilize credit and manufacturing.',
    tone: 'neutral',
    clickable: false,
  },
  {
    id: 'arch-2020',
    tag: '2020 · Capitol Wire',
    headline: 'Bipartisan Relief Bill Advances Amid Supply Shock',
    snippet: 'Treasury deploys emergency liquidity across main street.',
    tone: 'critical',
    clickable: false,
  },
];

function trimSnippet(text: string, maxLen = 74): string {
  const clean = text.trim().replace(/\s+/g, ' ');
  if (!clean) return '';
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 1).trimEnd()}…`;
}

export const HeaderNewsTicker: React.FC<HeaderNewsTickerProps> = ({
  phase,
  history,
  newsFeed,
  startingYear,
  onSelectTab,
}) => {
  const [isPaused, setIsPaused] = useState(false);

  const items = useMemo<DeskHeadlineSnippet[]>(() => {
    if (phase === 'TITLE_SETUP') {
      return HISTORICAL_ARCHIVE_SNIPPETS;
    }

    const combined: DeskHeadlineSnippet[] = [];
    const seenHeadlines = new Set<string>();

    const recentWire = [...newsFeed].slice(-10).reverse();
    for (const item of recentWire) {
      const headline = item.headline.trim();
      if (!headline || seenHeadlines.has(headline.toLowerCase())) continue;
      seenHeadlines.add(headline.toLowerCase());

      const cal = formatMonthCalendar(item.month, startingYear);
      combined.push({
        id: item.id,
        tag: `${cal.shortDate} · ${item.outlet}`,
        headline,
        snippet: trimSnippet(item.summary),
        tone: item.tone,
        clickable: phase !== 'CAREER_END',
      });
    }

    const recentHistory = [...history].slice(-6).reverse();
    for (const entry of recentHistory) {
      const headline = entry.outcome.newspaperHeadline.trim();
      if (!headline || seenHeadlines.has(headline.toLowerCase())) continue;
      seenHeadlines.add(headline.toLowerCase());

      const cal = formatMonthCalendar(entry.month, startingYear);
      const snippet = trimSnippet(
        entry.outcome.newspaperSubhead || entry.outcome.outcomeNarrative
      );
      combined.push({
        id: `hist-m${entry.month}`,
        tag: `${cal.shortDate} · ${entry.outcome.newspaperOutlet}`,
        headline,
        snippet,
        tone:
          entry.outcome.metricDeltas.approval >= 0.8
            ? 'positive'
            : entry.outcome.metricDeltas.approval <= -1.2
            ? 'critical'
            : 'neutral',
        clickable: phase !== 'CAREER_END',
      });
    }

    if (combined.length === 0) {
      return HISTORICAL_ARCHIVE_SNIPPETS;
    }

    return combined.slice(0, 12);
  }, [phase, history, newsFeed, startingYear]);

  const loopItems = [...items, ...items];

  return (
    <div
      aria-label="Active news desk headline ticker"
      className="border-t border-[#E4DFD5] bg-[#0F1F38] text-stone-100"
    >
      <div className="mx-auto flex max-w-[1340px] items-center">
        <div className="flex items-center gap-2 border-r border-white/15 bg-[#0A1629] px-4 py-1.5 shrink-0">
          <Newspaper
            className="h-3.5 w-3.5 text-[#D4A84B]"
            aria-hidden="true"
          />
          <span className="font-mono-num text-[11px] font-semibold tracking-wide text-[#E7C675] whitespace-nowrap">
            Press Wire
          </span>
        </div>

        <div
          className="ticker-container relative flex-1 overflow-hidden py-1.5"
          aria-live="off"
        >
          <div
            className={`animate-ticker flex w-max items-center gap-7 px-4 ${
              isPaused ? 'ticker-paused' : ''
            }`}
          >
            {loopItems.map((item, idx) => (
              <button
                key={`${item.id}-${idx}`}
                type="button"
                disabled={!item.clickable}
                onClick={() => {
                  if (item.clickable) onSelectTab('news');
                }}
                className={`inline-flex items-center gap-2 text-left text-[11px] whitespace-nowrap transition-colors ${
                  item.clickable
                    ? 'hover:text-white cursor-pointer'
                    : 'cursor-default'
                }`}
              >
                <span
                  className={`font-mono-num font-semibold ${
                    item.tone === 'critical'
                      ? 'text-red-300'
                      : item.tone === 'positive'
                      ? 'text-emerald-300'
                      : 'text-[#E7C675]'
                  }`}
                >
                  {item.tag}
                </span>
                <span className="text-white/35" aria-hidden="true">
                  ·
                </span>
                <span className="font-semibold text-white">
                  {item.headline}
                </span>
                {item.snippet && (
                  <span className="text-slate-300">— {item.snippet}</span>
                )}
                <span className="pl-3 text-white/20" aria-hidden="true">
                  /
                </span>
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsPaused((p) => !p)}
          aria-label={isPaused ? 'Resume news desk ticker' : 'Pause news desk ticker'}
          className="flex items-center gap-1.5 border-l border-white/15 bg-[#0A1629] px-3.5 py-1.5 text-[11px] font-medium text-slate-300 hover:bg-[#172B4D] hover:text-white whitespace-nowrap shrink-0 transition-colors"
        >
          {isPaused ? (
            <>
              <Play className="h-3 w-3 text-[#E7C675]" aria-hidden="true" />
              <span>Play</span>
            </>
          ) : (
            <>
              <Pause className="h-3 w-3 text-[#E7C675]" aria-hidden="true" />
              <span>Pause</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
