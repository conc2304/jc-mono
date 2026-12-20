import { lazy, Suspense } from 'react';

import { LoadingFallback } from '@jc/ui-components';

const VoidLabPage = lazy(() => import('../components/void/void-lab-page'));

export default function LabRoute() {
  return (
    <Suspense fallback={<LoadingFallback message="Spinning up the Tern." />}>
      <VoidLabPage />
    </Suspense>
  );
}
