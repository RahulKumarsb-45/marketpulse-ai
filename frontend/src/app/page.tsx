'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { PageLoading } from '@/components/ui/spinner';
import { useAuth } from '@/features/auth/auth-context';

export default function HomePage() {
  const { user, isLoading } = useAuth();
  const router = useRouter();

  React.useEffect(() => {
    if (isLoading) return;
    if (user) {
      router.replace('/workspaces');
    } else {
      router.replace('/login');
    }
  }, [user, isLoading, router]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <PageLoading label="Loading MarketPulse AI..." />
    </div>
  );
}
