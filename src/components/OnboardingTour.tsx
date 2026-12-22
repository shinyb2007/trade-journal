import { useState } from 'react';
import {
  BarChart3,
  Calculator,
  CandlestickChart,
  Sun,
  Upload,
  X,
} from 'lucide-react';

interface OnboardingTourProps {
  isOpen: boolean;
  onComplete: () => void;
}

const STEPS = [
  {
    title: 'Welcome to Trade Journal',
    icon: CandlestickChart,
    body: 'A clean, distraction-free workspace to track your setups, execution discipline, and performance—without spreadsheet clutter.',
    highlights: [
      'Private per-account storage with Row Level Security',
      'Light, Dark, and System themes tuned for long sessions',
    ],
  },
  {
    title: 'Log Your First Trade',
    icon: Upload,
    body: 'Use the two primary buttons in the Action Bar right below your greeting:',
    highlights: [
      'Upload Screenshot: Auto-parses TradingView charts into Entry, SL, TP, and R:R.',
      'Manual Entry: Type trade levels directly with live R:R calculation.',
    ],
  },
  {
    title: 'Daily Routine Pills',
    icon: Sun,
    body: 'Build consistency before and after the market closes using the routine pills on the right of the Action Bar:',
    highlights: [
      'Check-In: Lock in your morning energy, market bias, and daily rule.',
      'Off-Day: Protect your discipline streak on no-trade days.',
      'End Day: 2-minute shutdown recap with a note for tomorrow.',
    ],
  },
  {
    title: 'Built-In Trading Tools',
    icon: Calculator,
    body: 'Your risk and privacy tools are labeled clearly in the top bar and the sidebar Tools group:',
    highlights: [
      'Risk Calculator: Position sizing, half-risk loss warnings, and drawdown recovery math.',
      'Hide $ / R-Mode: Blur dollar balances or view everything purely in R-multiples.',
      'Ctrl+K / P: Open Command Search or your Setup Cheat Sheet anytime.',
    ],
  },
  {
    title: 'Analytics & Market News',
    icon: BarChart3,
    body: 'Explore your edge across four focused Analytics tabs and stay synced with the market:',
    highlights: [
      'Overview, Playbook & Timing, Galleries (Hall of Fame / Graveyard), and Fun & Sim.',
      'News tab: Live Market Mood, Macro Calendar, and ticker-filtered headlines.',
    ],
  },
] as const;

export function OnboardingTour({ isOpen, onComplete }: OnboardingTourProps) {
  const [stepIdx, setStepIdx] = useState(0);

  if (!isOpen) return null;

  const step = STEPS[stepIdx];
  const Icon = step.icon;
  const isFirst = stepIdx === 0;
  const isLast = stepIdx === STEPS.length - 1;

  function handleNext() {
    if (isLast) {
      setStepIdx(0);
      onComplete();
    } else {
      setStepIdx((prev) => prev + 1);
    }
  }

  function handleSkip() {
    setStepIdx(0);
    onComplete();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F131A]/65">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="onboarding-title"
        className="w-full max-w-md bg-white dark:bg-[#161B22] border border-[#E0E3EB] dark:border-[#2A2E39] rounded-lg overflow-hidden"
      >
        {/* Top bar */}
        <div className="px-5 py-3.5 border-b border-[#E0E3EB] dark:border-[#2A2E39] flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6A6D78] dark:text-[#868993] tabular-nums">
            {stepIdx + 1} of {STEPS.length}
          </span>
          <button
            type="button"
            onClick={handleSkip}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#6A6D78] dark:text-[#868993] hover:text-[#131722] dark:hover:text-[#D1D4DC]"
          >
            <span>Skip Tour</span>
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Step Content */}
        <div className="p-5 space-y-4">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-[#F8F9FD] dark:bg-[#0F131A] flex items-center justify-center text-[#2962FF] shrink-0">
              <Icon className="h-4 w-4" />
            </div>
            <h2 id="onboarding-title" className="text-base font-semibold text-[#131722] dark:text-[#D1D4DC]">
              {step.title}
            </h2>
          </div>

          <p className="text-xs text-[#6A6D78] dark:text-[#868993] leading-relaxed">
            {step.body}
          </p>

          <ul className="space-y-2 rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-[#F8F9FD] dark:bg-[#0F131A] p-3.5 text-xs text-[#131722] dark:text-[#D1D4DC]">
            {step.highlights.map((item) => (
              <li key={item} className="flex items-start gap-2 leading-relaxed">
                <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#089981] shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          {/* Step progress dots */}
          <div className="flex items-center justify-center gap-1.5 pt-1">
            {STEPS.map((s, idx) => (
              <span
                key={s.title}
                className={`h-1.5 rounded-full transition-all ${
                  idx === stepIdx
                    ? 'w-5 bg-[#2962FF]'
                    : 'w-1.5 bg-[#E0E3EB] dark:bg-[#2A2E39]'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-[#E0E3EB] dark:border-[#2A2E39] bg-[#F8F9FD] dark:bg-[#0F131A] flex items-center justify-between">
          <button
            type="button"
            disabled={isFirst}
            onClick={() => setStepIdx((prev) => Math.max(0, prev - 1))}
            className="rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#161B22] disabled:opacity-40 disabled:cursor-not-allowed px-3.5 py-1.5 text-xs font-medium text-[#131722] dark:text-[#D1D4DC]"
          >
            Back
          </button>

          <button
            type="button"
            onClick={handleNext}
            className="rounded-md bg-[#2962FF] hover:bg-[#1E53E5] px-4 py-1.5 text-xs font-semibold text-white transition-colors"
          >
            {isLast ? 'Start Trading' : 'Next'}
          </button>
        </div>
      </div>
    </div>
  );
}
