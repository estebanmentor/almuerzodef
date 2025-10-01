
"use client";

import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import { AppProviders } from './app-providers';
import { Toaster } from '@/components/ui/toaster';

import './globals.css';
import { cn } from '@/lib/utils';
import type { PropsWithChildren } from 'react';
import { usePathname } from 'next/navigation';
import { AppHeader } from '@/components/app/header';
import { useAuth } from '@/hooks/use-auth';
import { Loader2 } from 'lucide-react';

const inter = Inter({ subsets: ['latin'], variable: '--font-sans' });

// These cannot be dynamic, so we define them here.
// export const metadata: Metadata = {
//   title: 'almuerzo.cl',
//   description: 'Organiza, pide o descubre tu próximo almuerzo.',
// };

// export const viewport: Viewport = {
//   themeColor: [
//     { media: '(prefers-color-scheme: light)', color: 'white' },
//     { media: '(prefers-color-scheme: dark)', color: 'black' },
//   ],
// };


const noHeaderRoutes = ['/auth/login', '/auth/signup'];
const noHeaderPrefixes = ['/take-away/order'];

function AppLayout({ children }: PropsWithChildren) {
  const { user, loading } = useAuth();
  const pathname = usePathname();

  const isAuthRoute = noHeaderRoutes.includes(pathname);
  const isPublicOrderRoute = noHeaderPrefixes.some(prefix => pathname.startsWith(prefix));

  if (loading && !isAuthRoute && !isPublicOrderRoute) {
    return (
      <div className="flex h-screen w-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  // If on an auth route, just render the children without the main layout
  if (isAuthRoute) {
    return <>{children}</>;
  }
  
  // Render main app layout for protected routes
  const showHeader = !isPublicOrderRoute;

  return (
    <div className="flex min-h-screen flex-col">
      {showHeader && <AppHeader />}
      <main
        className={cn(
          'flex-1',
          showHeader && 'pt-16' // Add padding to offset the fixed header
        )}
      >
        <div className={cn("container mx-auto px-4 md:px-6 lg:px-8 h-full")}>
          {children}
        </div>
      </main>
    </div>
  );
}


export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
       <head>
        <title>almuerzo.cl</title>
        <meta name="description" content="Organiza, pide o descubre tu próximo almuerzo." />
      </head>
      <body className={cn('min-h-screen bg-background font-sans antialiased', inter.variable)}>
        <AppProviders>
          <AppLayout>
            {children}
          </AppLayout>
          <Toaster />
        </AppProviders>
      </body>
    </html>
  );
}
