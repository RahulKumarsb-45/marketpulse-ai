import type { Metadata } from 'next';
import { ToastProvider } from '@/components/ui/toast';
import { AnalyticsFilterProvider } from '@/features/analytics/analytics-context';
import { AuthProvider } from '@/features/auth/auth-context';
import { WorkspaceProvider } from '@/features/workspaces/workspace-context';
import './globals.css';

export const metadata: Metadata = {
  title: 'MarketPulse AI — Marketing Intelligence Platform',
  description:
    'Workspace, business, and product catalog foundation for MarketPulse AI.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <ToastProvider>
          <AuthProvider>
            <WorkspaceProvider>
              <AnalyticsFilterProvider>{children}</AnalyticsFilterProvider>
            </WorkspaceProvider>
          </AuthProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
