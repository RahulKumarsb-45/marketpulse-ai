import * as React from 'react';
import { Activity } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

interface AuthLayoutCardProps {
  title: string;
  description: string;
  children: React.ReactNode;
}

export function AuthLayoutCard({ title, description, children }: AuthLayoutCardProps) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-12">
      <div className="mb-6 flex items-center gap-2.5">
        <Activity className="h-6 w-6 text-primary" />
        <span className="text-xl font-semibold tracking-tight text-foreground">
          MarketPulse AI
        </span>
      </div>

      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent>{children}</CardContent>
      </Card>
    </div>
  );
}
