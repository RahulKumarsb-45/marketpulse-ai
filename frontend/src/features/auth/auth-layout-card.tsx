import * as React from 'react';
import { BrandHomeLink } from '@/components/layout/brand-home-link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ThemeToggle } from '@/components/ui/theme-toggle';

interface AuthLayoutCardProps {
  title: string;
  description: string;
  children: React.ReactNode;
}

export function AuthLayoutCard({ title, description, children }: AuthLayoutCardProps) {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-background px-4 py-12">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,hsl(var(--primary)/0.10),transparent_60%)]"
      />
      <div className="absolute right-4 top-4">
        <ThemeToggle />
      </div>

      <div className="relative mb-6">
        <BrandHomeLink />
      </div>

      <Card className="relative w-full max-w-md shadow-elevated">
        <CardHeader>
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent>{children}</CardContent>
      </Card>
    </div>
  );
}
