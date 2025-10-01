

"use client";

import { OrganizeLunchClient } from '@/components/app/organize-lunch-client';
import { RestaurantProvider } from '@/hooks/use-restaurants';
import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';

function OrganizePageContent() {
    const searchParams = useSearchParams();
    const initialRestaurantName = searchParams.get('restaurant') || "";

    return <OrganizeLunchClient initialRestaurantName={initialRestaurantName} />;
}


// This wrapper is needed because the page uses searchParams, which
// are only available in a component wrapped in a Suspense boundary.
export default function OrganizePage() {
  return (
    <RestaurantProvider fetchMode="all">
        <Suspense fallback={<div>Loading...</div>}>
          <OrganizePageContent />
        </Suspense>
    </RestaurantProvider>
  );
}
