'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { PageLoading } from '@/components/ui/spinner';

export default function AIAnalystIndexPage() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/ai-analyst/overview');
  }, [router]);

  return (
    <div className="flex min-h-screen items-center justify-center">
      <PageLoading label="Loading AI Analyst..." />
    </div>
  );
}
