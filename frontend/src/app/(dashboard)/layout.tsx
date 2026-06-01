'use client';

import { TooltipProvider } from '@/components/ui/tooltip';
import { DashboardLayout } from '@/components/layout/dashboard-layout';

interface DashboardGroupLayoutProps {
  children: React.ReactNode;
}

export default function DashboardGroupLayout({ children }: DashboardGroupLayoutProps) {
  return (
    <TooltipProvider>
      <DashboardLayout>{children}</DashboardLayout>
    </TooltipProvider>
  );
}
