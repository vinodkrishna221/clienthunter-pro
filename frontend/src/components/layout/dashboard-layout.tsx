'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  SidebarInset,
} from '@/components/ui/sidebar';
import {
  LayoutDashboard,
  Radar,
  Users,
  Settings,
  Phone,
  PhoneCall,
  PhoneOutgoing,
  Calendar,
  Megaphone,
  Bot,
  MessageSquare,
  Terminal,
  LayoutTemplate,
  Sparkles,
  BookOpen,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const routes = [
  {
    label: 'Dashboard',
    icon: LayoutDashboard,
    href: '/dashboard',
    active: (path: string) => path === '/dashboard',
  },
  {
    label: 'Pipeline',
    icon: Radar,
    href: '/pipeline',
    active: (path: string) => path === '/pipeline',
  },
  {
    label: 'Templates',
    icon: LayoutTemplate,
    href: '/templates',
    active: (path: string) => path === '/templates',
  },
  {
    label: 'Outreach Prompt',
    icon: MessageSquare,
    href: '/outreach-prompt',
    active: (path: string) => path === '/outreach-prompt',
  },
  {
    label: 'Leads',
    icon: Users,
    href: '/leads',
    active: (path: string) => path.startsWith('/leads'),
  },
  {
    label: 'What\'s New',
    icon: Sparkles,
    href: '/whats-new',
    active: (path: string) => path === '/whats-new',
  },
  {
    label: 'Docs',
    icon: BookOpen,
    href: '/docs',
    active: (path: string) => path === '/docs',
  },
  {
    label: 'Settings',
    icon: Settings,
    href: '/settings',
    active: (path: string) => path === '/settings',
  },
];

const voiceRoutes = [
  {
    label: 'Voice Dashboard',
    icon: Phone,
    href: '/voice',
    active: (path: string) => path === '/voice',
  },
  {
    label: 'Single Call',
    icon: PhoneOutgoing,
    href: '/voice/call',
    active: (path: string) => path === '/voice/call',
  },
  {
    label: 'Call Logs',
    icon: PhoneCall,
    href: '/voice/calls',
    active: (path: string) => path === '/voice/calls',
  },
  {
    label: 'Appointments',
    icon: Calendar,
    href: '/voice/appointments',
    active: (path: string) => path === '/voice/appointments',
  },
  {
    label: 'Campaigns',
    icon: Megaphone,
    href: '/voice/campaigns',
    active: (path: string) => path.startsWith('/voice/campaigns'),
  },
  {
    label: 'Agent Profiles',
    icon: Bot,
    href: '/voice/agents',
    active: (path: string) => path === '/voice/agents',
  },
  {
    label: 'Prompt Editor',
    icon: MessageSquare,
    href: '/voice/prompt',
    active: (path: string) => path === '/voice/prompt',
  },
  {
    label: 'CRM',
    icon: Users,
    href: '/voice/crm',
    active: (path: string) => path === '/voice/crm',
  },
  {
    label: 'System Logs',
    icon: Terminal,
    href: '/voice/logs',
    active: (path: string) => path === '/voice/logs',
  },
];

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <SidebarProvider>
      <Sidebar
        variant="sidebar"
        collapsible="icon"
        className="border-r border-border/50 bg-sidebar"
      >
        <SidebarHeader className="border-b border-sidebar-border/50 px-4 py-3">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-primary font-display text-sm font-bold text-primary-foreground">
              C
            </div>
            <div className="flex flex-col">
              <span className="font-display text-sm font-bold leading-tight tracking-wide text-sidebar-foreground">
                CLIENTHUNTER
              </span>
              <span className="text-[10px] tracking-widest text-sidebar-foreground/50">
                PRO
              </span>
            </div>
          </div>
        </SidebarHeader>

        <SidebarContent className="px-2 py-4">
          <SidebarGroup>
            <SidebarGroupLabel className="font-display text-xs font-semibold tracking-widest text-sidebar-foreground/40">
              NAVIGATION
            </SidebarGroupLabel>
            <SidebarMenu className="mt-2 space-y-1">
              {routes.map((route) => {
                const isActive = route.active(pathname);
                return (
                  <SidebarMenuItem key={route.href}>
                    <SidebarMenuButton
                      asChild
                      isActive={isActive}
                      tooltip={route.label}
                      className={cn(
                        'font-display text-xs tracking-wide transition-all duration-200',
                        isActive
                          ? 'bg-sidebar-primary text-sidebar-primary-foreground shadow-[0_0_12px_hsl(36_100%_50%/0.3)]'
                          : 'hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
                      )}
                    >
                      <Link href={route.href}>
                        <route.icon className="h-4 w-4" />
                        <span>{route.label}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroup>

          <SidebarGroup>
            <SidebarGroupLabel className="font-display text-xs font-semibold tracking-widest text-sidebar-foreground/40">
              VOICE
            </SidebarGroupLabel>
            <SidebarMenu className="mt-2 space-y-1">
              {voiceRoutes.map((route) => {
                const isActive = route.active(pathname);
                return (
                  <SidebarMenuItem key={route.href}>
                    <SidebarMenuButton
                      asChild
                      isActive={isActive}
                      tooltip={route.label}
                      className={cn(
                        'font-display text-xs tracking-wide transition-all duration-200',
                        isActive
                          ? 'bg-sidebar-primary text-sidebar-primary-foreground shadow-[0_0_12px_hsl(36_100%_50%/0.3)]'
                          : 'hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
                      )}
                    >
                      <Link href={route.href}>
                        <route.icon className="h-4 w-4" />
                        <span>{route.label}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroup>
        </SidebarContent>

        <SidebarFooter className="border-t border-sidebar-border/50 p-4">
          <div className="flex items-center gap-2">
            <div className="h-2 w-2 rounded-full bg-accent shadow-[0_0_8px_hsl(140_60%_45%)]" />
            <span className="text-xs tracking-wide text-sidebar-foreground/50">
              SYSTEM ACTIVE
            </span>
          </div>
        </SidebarFooter>
      </Sidebar>

      <SidebarInset className="flex flex-col">
        <header className="sticky top-0 z-10 flex h-14 items-center gap-4 border-b border-border/50 bg-background/95 px-6 backdrop-blur-sm">
          <SidebarTrigger className="text-foreground/60 hover:text-foreground" />
          <div className="flex-1" />
          <div className="flex items-center gap-2 text-xs tracking-wide text-muted-foreground">
            <div className="h-1.5 w-1.5 rounded-full bg-accent animate-pulse" />
            <span>MONITORING</span>
          </div>
        </header>
        <main className="flex-1 overflow-auto px-6 py-6">
          {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
