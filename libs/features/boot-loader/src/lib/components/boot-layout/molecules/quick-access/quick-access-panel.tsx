import { useMemo, useState } from 'react';
import {
  Box,
  Stack,
  Typography,
  alpha,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import {
  DescriptionOutlined,
  FolderOpenOutlined,
  GitHub,
  LinkedIn,
  MailOutline,
  OpenInNew,
  SvgIconComponent,
} from '@mui/icons-material';

import { AugmentedButton } from '@jc/ui-components';

import {
  QUICK_ACCESS_DEFAULT_TRAILING,
  QUICK_ACCESS_HEADER_PREFIX,
  QuickAccessDestination,
  QuickAccessId,
  getQuickAccessDestinations,
} from './quick-access-destinations';

const ICON_MAP: Record<QuickAccessId, SvgIconComponent> = {
  projects: FolderOpenOutlined,
  resume: DescriptionOutlined,
  github: GitHub,
  linkedin: LinkedIn,
  contact: MailOutline,
};

const ROW_SIZE = 3;

function chunkDestinations(destinations: QuickAccessDestination[]) {
  const rows: QuickAccessDestination[][] = [];
  for (let i = 0; i < destinations.length; i += ROW_SIZE) {
    rows.push(destinations.slice(i, i + ROW_SIZE));
  }
  return rows;
}

function getButtonGroupShape(
  destination: QuickAccessDestination,
  index: number,
  totalItems: number
) {
  if (destination.id === 'projects') return 'buttonLeftTop' as const;
  if (destination.id === 'github') return 'buttonRightTop' as const;
  if (totalItems === 1) return 'buttonClipped' as const;
  if (index === 0) return 'buttonLeft' as const;
  if (index === totalItems - 1) return 'buttonRight' as const;
  return 'buttonMiddle' as const;
}

export type QuickAccessPanelProps = {
  isComplete: boolean;
  pendingId: string | null;
  requestInternal: (id: string, route: string) => void;
  clearPending?: () => void;
  destinations?: QuickAccessDestination[];
};

export const QuickAccessPanel = ({
  pendingId,
  requestInternal,
  destinations: destinationsProp,
}: QuickAccessPanelProps) => {
  const theme = useTheme();
  const isNarrow = useMediaQuery(theme.breakpoints.down('md'));
  const destinations = useMemo(
    () => destinationsProp ?? getQuickAccessDestinations(),
    [destinationsProp]
  );
  const rows = useMemo(() => chunkDestinations(destinations), [destinations]);

  const [hoveredId, setHoveredId] = useState<QuickAccessId | null>(null);
  const [focusedId, setFocusedId] = useState<QuickAccessId | null>(null);

  const activeId = focusedId ?? hoveredId;
  const trailing =
    destinations.find((d) => d.id === activeId)?.statusMessage ??
    QUICK_ACCESS_DEFAULT_TRAILING;

  const headerText = isNarrow
    ? 'QUICK ACCESS'
    : `${QUICK_ACCESS_HEADER_PREFIX} ${trailing}`;

  return (
    <Box
      width="100%"
      p={3}
      flexShrink={0}
      data-augmented-ui="both br-clip bl-clip tr-clip tl-clip"
      sx={{
        '--aug-all-width': '25px',
        '--aug-all-height': '25px',
        '--aug-border-bg': theme.palette.primary.main,
        '--aug-border-all': '1px',
        '--aug-inlay-bg': theme.palette.background.paper,
        '--aug-inlay-opacity': 0.6,
        '--aug-inlay-x': '1rem',
        '--aug-inlay-y': '1rem',
      }}
    >
      <Typography
        variant="caption"
        color="primary"
        component="p"
        aria-live="polite"
        sx={{
          fontFamily: 'monospace',
          fontSize: '0.7rem',
          letterSpacing: '0.04em',
          lineHeight: 1.4,
          minHeight: '1.4em',
          mb: 1,
          textAlign: 'left',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        }}
      >
        {headerText}
      </Typography>

      <Box
        sx={{
          borderBottom: `1px solid ${alpha(theme.palette.primary.main, 0.5)}`,
          mb: 1.5,
        }}
      />

      <Stack gap={1}>
        {rows.map((row, rowIndex) => (
          <Box
            key={`quick-access-row-${rowIndex}`}
            display="flex"
            alignItems="stretch"
            justifyContent="center"
            width="100%"
          >
            {row.map((destination, index) => (
              <QuickAccessCell
                key={destination.id}
                destination={destination}
                pending={pendingId === destination.id}
                shape={getButtonGroupShape(destination, index, row.length)}
                onHoverChange={(id) => setHoveredId(id)}
                onFocusChange={(id) => setFocusedId(id)}
                onInternalActivate={requestInternal}
              />
            ))}
          </Box>
        ))}
      </Stack>
    </Box>
  );
};

type CellProps = {
  destination: QuickAccessDestination;
  pending: boolean;
  shape: ReturnType<typeof getButtonGroupShape>;
  onHoverChange: (id: QuickAccessId | null) => void;
  onFocusChange: (id: QuickAccessId | null) => void;
  onInternalActivate: (id: string, route: string) => void;
};

const QuickAccessCell = ({
  destination,
  pending,
  shape,
  onHoverChange,
  onFocusChange,
  onInternalActivate,
}: CellProps) => {
  const Icon = ICON_MAP[destination.id];
  const showExternalHint =
    destination.kind === 'external' && destination.openInNewTab;

  const content = (
    <Stack
      alignItems="center"
      justifyContent="center"
      gap={0.5}
      sx={{ width: '100%', py: 0.25 }}
    >
      <Stack direction="row" alignItems="center" spacing={0.25}>
        <Icon
          aria-hidden
          focusable="false"
          sx={{ color: 'primary.main', fontSize: 16 }}
        />
        {showExternalHint ? (
          <OpenInNew
            aria-hidden
            focusable="false"
            sx={{ color: 'primary.main', fontSize: 10 }}
          />
        ) : null}
      </Stack>
      <Typography
        variant="caption"
        component="span"
        color="primary"
        sx={{
          fontFamily: 'monospace',
          fontSize: '0.65rem',
          letterSpacing: '0.06em',
          textTransform: 'uppercase',
          lineHeight: 1.2,
          textAlign: 'center',
        }}
      >
        {destination.label}
      </Typography>
    </Stack>
  );

  const sharedButtonProps = {
    color: 'primary' as const,
    variant: 'outlined' as const,
    size: 'large' as const,
    shape,
    'aria-label': destination.label,
    'aria-busy': pending || undefined,
    onMouseEnter: () => onHoverChange(destination.id),
    onMouseLeave: () => onHoverChange(null),
    onFocus: () => onFocusChange(destination.id),
    onBlur: () => onFocusChange(null),
    sx: {
      flex: 1,
      minHeight: 64,
      opacity: pending ? 0.75 : 1,
      px: 0.5,
    },
  };

  if (destination.kind === 'external' && destination.href) {
    return (
      <AugmentedButton
        {...sharedButtonProps}
        component="a"
        href={destination.href}
        target={destination.openInNewTab ? '_blank' : undefined}
        rel={destination.openInNewTab ? 'noopener noreferrer' : undefined}
      >
        {content}
      </AugmentedButton>
    );
  }

  return (
    <AugmentedButton
      {...sharedButtonProps}
      type="button"
      onClick={() => {
        if (!destination.route) return;
        onInternalActivate(destination.id, destination.route);
      }}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.stopPropagation();
        }
      }}
    >
      {content}
    </AugmentedButton>
  );
};
