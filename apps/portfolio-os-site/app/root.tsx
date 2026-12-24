import { useState, type ReactNode } from 'react';
import { Box } from '@mui/material';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  type LinksFunction,
  type MetaFunction,
} from 'react-router';

// Must load before @jc/* styles so their augmented-ui overrides win the cascade.
// eslint-disable-next-line import/order
import 'augmented-ui/augmented-ui.min.css';
import { EnhancedThemeProvider, enhancedThemes } from '@jc/themes';
import {
  CloudflareMediaProvider,
  ErrorBoundary,
  LoadingFallback,
  MediaProvider,
} from '@jc/ui-components';

import { usePageViewTracking } from './analytics/use-page-view-tracking';
import { ThemedBgContainer } from './components/themed-bg-container';
import { WarpTransitionProvider } from './components/warp/warp-transition-provider';
import { linkDescriptors, metaDescriptors, structuredData } from './config/seo';

export const meta: MetaFunction = () => metaDescriptors;
export const links: LinksFunction = () => linkDescriptors;

const mediaProviderService = new CloudflareMediaProvider();

export function Layout({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 1000 * 60, // 1 minute
            refetchOnWindowFocus: true,
          },
        },
      })
  );

  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />

        {/* Add JSON-LD structured data */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(structuredData),
          }}
        />

        <Meta />
        <Links />
      </head>
      <body>
        <QueryClientProvider client={queryClient}>
          <EnhancedThemeProvider
            themes={enhancedThemes}
            defaultThemeId="developer-terminal"
            defaultColorMode="system"
            themeStorageKey="clyzby-app-theme"
            colorModeStorageKey="clyzby-app-color-mode"
          >
            <ErrorBoundary>
              <MediaProvider
                provider={mediaProviderService}
                defaultContext="gallery"
              >
                <ThemedBgContainer />
                {children}
              </MediaProvider>
            </ErrorBoundary>
          </EnhancedThemeProvider>
        </QueryClientProvider>
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export function HydrateFallback() {
  return (
    <Box
      className="hydrate-fallback"
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        // Light mode gradient
        background: 'linear-gradient(135deg, #f5f5f5 0%, #e8e8e8 100%)',
        color: '#000000',
        // Dark mode gradient
        '@media (prefers-color-scheme: dark)': {
          background: 'linear-gradient(135deg, #1a1a1a 0%, #0a0a0a 100%)',
          color: '#ffffff',
          '& .loading-message': {
            color: '#ffffff',
          },
        },
      }}
    >
      <LoadingFallback message="Loading Jose Conchello's Portfolio Site:" />
    </Box>
  );
}

export default function App() {
  usePageViewTracking();
  return (
    <WarpTransitionProvider>
      <Outlet />
    </WarpTransitionProvider>
  );
}
