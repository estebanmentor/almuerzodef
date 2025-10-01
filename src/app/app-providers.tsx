
"use client";

import type { PropsWithChildren } from 'react';
import { AuthProvider } from "@/hooks/use-auth";
import { ContactProvider } from "@/hooks/use-contacts";
import { RestaurantProvider } from '@/hooks/use-restaurants';

export function AppProviders({ children }: PropsWithChildren) {
    return (
        <AuthProvider>
            {/* RestaurantProvider is now used on a per-page basis 
                to specify fetchMode, so it's removed from here. */}
            <ContactProvider>
            {children}
            </ContactProvider>
        </AuthProvider>
    )
}
