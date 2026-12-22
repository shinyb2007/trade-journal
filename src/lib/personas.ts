import type { PersonaId } from './storage';

export interface PersonaCopy {
  id: PersonaId;
  label: string;
  tagline: string;
  greetingGreenDay: string;
  greetingRedDay: string;
  greetingNeutralDay: string;
  analyzingLine: string;
  emptyTradesTitle: string;
  emptyTradesSubtitle: string;
  emptyAnalyticsLine: string;
}

export const PERSONAS: Record<PersonaId, PersonaCopy> = {
  zen_monk: {
    id: 'zen_monk',
    label: 'Zen Monk',
    tagline: 'Calm, Stoic, capital preservation first',
    greetingGreenDay: 'Steady hands, calm mind. Protect the gains you earned today.',
    greetingRedDay: 'Losses are tuition, not identity. Breathe and preserve your capital.',
    greetingNeutralDay: 'Patience is a position. Wait only for clarity.',
    analyzingLine: 'Observing price structure in stillness...',
    emptyTradesTitle: 'An empty ledger is pure potential',
    emptyTradesSubtitle: 'Log a setup only when the market invites you.',
    emptyAnalyticsLine: 'Insights emerge once closed trades settle.',
  },
  strict_coach: {
    id: 'strict_coach',
    label: 'Strict Coach',
    tagline: 'Direct, disciplined, process-focused',
    greetingGreenDay: 'Good execution. Do not give back discipline on the next setup.',
    greetingRedDay: 'Red day on the board. Audit your rules before taking another click.',
    greetingNeutralDay: 'Stick to your A+ playbook. Zero impulsive entries.',
    analyzingLine: 'Extracting levels... verifying your plan discipline.',
    emptyTradesTitle: 'No trades logged yet',
    emptyTradesSubtitle: 'Click + Log Trade to record your setup and execution.',
    emptyAnalyticsLine: 'Close trades with PnL to unlock performance diagnostics.',
  },
  brutal_roaster: {
    id: 'brutal_roaster',
    label: 'Brutal Roaster',
    tagline: 'Dry humor, sarcastic, tough love',
    greetingGreenDay: 'Green day! Try not to celebrate by donating it all back.',
    greetingRedDay: 'Rough session. Maybe let the market cook without your wallet today.',
    greetingNeutralDay: 'No setups logged yet. Your brokerage account thanks you.',
    analyzingLine: 'Reading your candles... praying you respected your stop.',
    emptyTradesTitle: 'Nothing here yet',
    emptyTradesSubtitle: 'Either you stayed disciplined, or you forgot to log that FOMO trade.',
    emptyAnalyticsLine: 'No closed trades yet—your equity curve is currently a flatline.',
  },
};

export function getPersonaCopy(id: PersonaId): PersonaCopy {
  return PERSONAS[id] ?? PERSONAS.strict_coach;
}
