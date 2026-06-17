'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { TooltipProvider } from '@/components/ui/tooltip';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { AuthProvider, useAuth } from '@/components/auth/AuthProvider';

interface DashboardGroupLayoutProps {
  children: React.ReactNode;
}

function DashboardContent({ children }: { children: React.ReactNode }) {
  const { isLoading, user, profile } = useAuth();
  const router = useRouter();
  const [isRedirecting, setIsRedirecting] = useState(false);

  useEffect(() => {
    if (isLoading || isRedirecting) return;

    if (!user) {
      setIsRedirecting(true);
      router.replace('/login');
      return;
    }

    if (profile?.status === 'suspended') {
      setIsRedirecting(true);
      router.replace('/suspended');
    }
  }, [isLoading, user, profile, router, isRedirecting]);

  if (isLoading || isRedirecting) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!user) {
    // Fallback while useEffect redirect fires
    return null;
  }

  return <DashboardLayout>{children}</DashboardLayout>;
}

export default function DashboardGroupLayout({ children }: DashboardGroupLayoutProps) {
  return (
    <AuthProvider>
      <TooltipProvider>
        <DashboardContent>{children}</DashboardContent>
      </TooltipProvider>
    </AuthProvider>
  );
}

