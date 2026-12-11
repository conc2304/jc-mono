/**
 * Focus behavior after window content is replaced.
 * Collection windows (FileManager) and document windows (BrutalistTemplate)
 * share this contract.
 */
export type WindowFocusPolicy = 'preferred' | 'preserve' | 'restore';

export type WindowPendingFocus = {
  policy: WindowFocusPolicy;
  /** Matches [data-window-focus-key] after content commit (preserve). */
  preserveKey?: string;
};

export type ReplaceWindowContentOptions = {
  addToHistory?: boolean;
  metadata?: Record<string, unknown>;
  focusPolicy?: WindowFocusPolicy;
  preserveFocusKey?: string;
};
