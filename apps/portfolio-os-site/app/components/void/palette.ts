/** The lab keeps its own palette: the scene is painterly and does not follow the site theme. */
export const VOID = {
  ink: '#e8ecff',
  dim: '#8f98c0',
  accent: '#7fe3ff',
  warm: '#ffb38a',
  signal: '#ffd27a',
  glass: 'rgba(6, 8, 20, 0.66)',
  edge: 'rgba(150, 185, 255, 0.5)',
  frag: { halcyon: '#ffb347', vesper: '#7fb8ff', orrery: '#c9b8ff' },
} as const;

export const panelSx = (bevel = 14) => ({
  '--aug-border-all': '1px',
  '--aug-border-bg': VOID.edge,
  '--aug-inlay-all': '0px',
  '--aug-inlay-bg': VOID.glass,
  '--aug-tl': `${bevel}px`,
  '--aug-br': `${bevel}px`,
  backdropFilter: 'blur(6px)',
  color: VOID.ink,
});
