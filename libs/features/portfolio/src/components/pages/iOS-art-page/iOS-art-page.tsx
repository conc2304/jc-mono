import { lazy, Suspense, useState } from 'react';
import {
  Box,
  Button,
  Container,
  Paper,
  Typography,
  useTheme,
} from '@mui/material';
import { useMediaQuery } from '@mui/system';

import { MediaGallery, MediaGalleryProps } from '@jc/ui-components';

import ArtGalleryProcess, {
  ArtGalleryProcessProps,
} from './art-gallery-process';

const VisualAtlasShell = lazy(() =>
  import('../../visual-atlas/visual-atlas-shell').then((m) => ({
    default: m.VisualAtlasShell,
  }))
);

export const MediaGalleryPage = ({
  images,
  videos,
  showSkeletonDuration,
  lazy,
  rootMargin,
  threshold,
  processStartImages,
  processEndImages,
  decorImages,
  highlightVideo,
}: MediaGalleryProps & ArtGalleryProcessProps) => {
  const theme = useTheme();
  const isXs = useMediaQuery(theme.breakpoints.down('md'));
  const [atlasOpen, setAtlasOpen] = useState(false);
  const [selectedOrdinal, setSelectedOrdinal] = useState<number | null>(null);

  return (
    <Container
      className="MediaGalleryPage--root"
      maxWidth="lg"
      sx={{
        height: '100%',
        overflowY: 'auto',
        containerType: 'inline-size',
        px: isXs ? 0 : undefined,
      }}
    >
      <Paper
        elevation={3}
        sx={{
          p: 4,
          '@container (max-width: 769px)': {
            px: 1,
          },
        }}
      >
        <Box mb={4}>
          <ArtGalleryProcess
            processStartImages={processStartImages}
            processEndImages={processEndImages}
            decorImages={decorImages}
            highlightVideo={highlightVideo}
          />
        </Box>
        <Box
          display="flex"
          flexDirection={{ xs: 'column', sm: 'row' }}
          alignItems="center"
          justifyContent="space-between"
          gap={2}
          my={6}
        >
          <Typography
            variant="h1"
            sx={{
              fontSize: { xs: '2.5rem', md: '3.5rem', textAlign: 'center' },
              fontWeight: 300,
              color: 'text.primary',
            }}
          >
            The Gallery
          </Typography>
          <Button
            variant={atlasOpen ? 'contained' : 'outlined'}
            onClick={() => setAtlasOpen((v) => !v)}
            aria-expanded={atlasOpen}
          >
            Visual Atlas
          </Button>
        </Box>
        <Suspense fallback={null}>
          <VisualAtlasShell
            open={atlasOpen}
            onClose={() => setAtlasOpen(false)}
            selectedOrdinal={selectedOrdinal}
            onSelectOrdinal={setSelectedOrdinal}
          />
        </Suspense>
        <MediaGallery
          images={images}
          videos={videos}
          showSkeletonDuration={showSkeletonDuration}
          lazy={lazy}
          rootMargin={rootMargin}
          threshold={threshold}
          allowMobileScrolling={false}
          onMediaClick={(item) => {
            if (item.type === 'image') setSelectedOrdinal(item.index);
          }}
        />
      </Paper>
    </Container>
  );
};
