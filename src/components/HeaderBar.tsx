import React from 'react';
import { LogOut } from 'lucide-react';
import {
  GamePhase,
  NewsHeadlineItem,
  TermHistoryEntry,
  WorkspaceTab,
} from '../types/game';
import { PWAInstallControl } from './PWAInstallControl';
import { HeaderNewsTicker } from './HeaderNewsTicker';

interface HeaderBarProps {
  phase: GamePhase;
  activeTab: WorkspaceTab;
  history: TermHistoryEntry[];
  newsFeed: NewsHeadlineItem[];
  startingYear?: number;
  onSelectTab: (tab: WorkspaceTab) => void;
  onReturnToSetup: () => void;
  onOpenResign?: () => void;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({
  phase,
  activeTab,
  history,
  newsFeed,
  startingYear,
  onSelectTab,
  onReturnToSetup,
  onOpenResign,
}) => {
  const inGame = phase !== 'TITLE_SETUP';

  const navItems: { id: WorkspaceTab; label: string }[] =
    phase === 'CAREER_END'
      ? [
          { id: 'briefing', label: 'Legacy Dossier' },
          { id: 'policy_archive', label: 'Policy Archive' },
          { id: 'library', label: 'Presidential Library' },
        ]
      : [
          { id: 'briefing', label: 'Briefing Desk' },
          { id: 'news', label: 'News & Polls' },
          { id: 'cabinet', label: 'Cabinet' },
          { id: 'military', label: 'Situation Room' },
          { id: 'policy_archive', label: 'Policy Archive' },
          { id: 'library', label: 'Presidential Library' },
        ];

  return (
    <header className="sticky top-0 z-30 border-b border-[#E4DFD5] bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1340px] items-center justify-between gap-8 px-6 py-3.5">
        <button
          type="button"
          onClick={onReturnToSetup}
          className="font-display text-xl font-bold tracking-tight text-[#0F1F38] whitespace-nowrap shrink-0 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F1F38]"
        >
          Executive Term
        </button>

        {inGame ? (
          <nav
            aria-label="Administration views"
            className="hidden md:flex items-center gap-5 lg:gap-7 text-[13px] font-medium text-stone-600"
          >
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`relative py-1 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F1F38] ${
                    isActive
                      ? 'text-[#0F1F38] font-semibold'
                      : 'text-stone-500 hover:text-stone-900'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 -bottom-[15px] h-[2.5px] bg-[#A67C2E]"
                    />
                  )}
                </button>
              );
            })}
          </nav>
        ) : (
          <nav
            aria-label="Overview sections"
            className="hidden md:flex items-center gap-7 text-[13px] font-medium text-stone-600"
          >
            <a
              href="#candidate-profile"
              className="hover:text-[#0F1F38] transition-colors whitespace-nowrap shrink-0"
            >
              Candidate Profile
            </a>
            <a
              href="#administration-roster"
              className="hover:text-[#0F1F38] transition-colors whitespace-nowrap shrink-0"
            >
              Cabinet Slate
            </a>
            <a
              href="#starting-scenarios"
              className="hover:text-[#0F1F38] transition-colors whitespace-nowrap shrink-0"
            >
              Scenarios
            </a>
            <a
              href="#how-it-works"
              className="hover:text-[#0F1F38] transition-colors whitespace-nowrap shrink-0"
            >
              How It Works
            </a>
          </nav>
        )}

        <div className="flex items-center gap-2.5 shrink-0">
          {phase === 'PLAYING' && onOpenResign && (
            <button
              type="button"
              onClick={onOpenResign}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50/70 px-3 py-1.5 text-xs font-semibold text-red-800 transition-colors hover:bg-red-100 whitespace-nowrap shrink-0"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Resign</span>
            </button>
          )}
          <PWAInstallControl variant="header" />
        </div>
      </div>

      {inGame && (
        <nav
          aria-label="Mobile administration views"
          className="flex md:hidden items-center gap-1.5 overflow-x-auto border-t border-[#E4DFD5] bg-[#FAF8F4] px-4 py-2"
        >
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  isActive
                    ? 'bg-[#0F1F38] text-white'
                    : 'text-stone-600 hover:bg-stone-200/70'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      )}

      <HeaderNewsTicker
        phase={phase}
        history={history}
        newsFeed={newsFeed}
        startingYear={startingYear}
        onSelectTab={onSelectTab}
      />
    </header>
  );
};
