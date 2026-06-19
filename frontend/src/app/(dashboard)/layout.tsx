'use client';

import { TooltipProvider } from '@/components/ui/tooltip';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { AuthProvider, useAuth } from '@/components/auth/AuthProvider';
import { PostHogProvider } from '@/components/analytics/PostHogProvider';

interface DashboardGroupLayoutProps {
  children: React.ReactNode;
}

function DashboardContent({ children }: { children: React.ReactNode }) {
  const { isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  // The server-side middleware already handles auth redirects for
  // protected routes. If we got here, the user is authenticated.
  // Removing the client-side redirect prevents the infinite loop
  // that occurred when onAuthStateChange missed the initial session
  // but the middleware allowed the page through.

  return <DashboardLayout>{children}</DashboardLayout>;
}

export default function DashboardGroupLayout({ children }: DashboardGroupLayoutProps) {
  return (
    <AuthProvider>
      <PostHogProvider>
        <TooltipProvider>
          <DashboardContent>{children}</DashboardContent>
        </TooltipProvider>
      </PostHogProvider>
    </AuthProvider>
  );
}
