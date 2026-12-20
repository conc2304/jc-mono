import { trackEvent } from './ga4';

/**
 * Custom GA4 events. Params are low-cardinality enums and counts only, never
 * free text typed by visitors.
 */
export type EventParams = {
  easter_egg_start: Record<string, never>;
  easter_egg_unlock: { seconds: number };
  not_found_cta: { target: 'home' | 'secret_lab' };
  lab_intro_complete: { crawl_shown: boolean; crawl_watched: boolean };
  lab_command_first_use: { verb: string; command_count: number };
  lab_milestone: { milestone: string; command_count: number };
  lab_curio: { curio: string; curio_total: number };
  lab_exit: {
    method: 'command' | 'button';
    system: string;
    command_count: number;
    curio_total: number;
  };
};

export type EventName = keyof EventParams;

export const track = <K extends EventName>(name: K, params: EventParams[K]) =>
  trackEvent(name, params);
