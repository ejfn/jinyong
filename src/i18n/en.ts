import { EN_UI } from './en-ui.ts';
import { EN_DATA_A } from './en-data-a.ts';
import { EN_DATA_B } from './en-data-b.ts';
import { EN_EVENTS } from './en-events.ts';

/**
 * English localization table following official Jin Yong English translations
 * and the Localization Style Guide in `AGENTS.md`.
 */
export const EN: Record<string, string> = {
  ...EN_UI,
  ...EN_DATA_A,
  ...EN_DATA_B,
  ...EN_EVENTS,
};
