import type { Metadata } from 'next';
import { ToastProvider } from '@/components/ui/toast';
import { AnalyticsFilterProvider } from '@/features/analytics/analytics-context';
import { AuthProvider } from '@/features/auth/auth-context';
import { ThemeProvider } from '@/features/theme/theme-context';
import { WorkspaceProvider } from '@/features/workspaces/workspace-context';
import './globals.css';

export const metadata: Metadata = {
  title: 'MarketPulse AI — Marketing Intelligence Platform',
  description:
    'Plan, simulate, track, analyze, experiment, and optimize marketing investments with MarketPulse AI.',
};

const themeInitScript = `
(function() {
  try {
    var t = localStorage.getItem('mp_theme');
    var dark = t === 'dark' || ((!t || t === 'system') && window.matchMedia('(prefers-color-scheme: dark)').matches);
    if (dark) document.documentElement.classList.add('dark');
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body>
        <ThemeProvider>
          <ToastProvider>
            <AuthProvider>
              <WorkspaceProvider>
                <AnalyticsFilterProvider>{children}</AnalyticsFilterProvider>
              </WorkspaceProvider>
            </AuthProvider>
          </ToastProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
