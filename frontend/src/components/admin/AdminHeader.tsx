'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { createAdminBrowserClient } from '@/lib/admin-supabase-browser';

const navItems = [
  { href: '/admin', label: 'Dashboard' },
  { href: '/admin/waitlist', label: 'Waitlist' },
  { href: '/admin/users', label: 'Users' },
  { href: '/admin/usage', label: 'Usage' },
];

export function AdminHeader() {
  const pathname = usePathname();
  const router = useRouter();

  // Don't show header on login page
  if (pathname === '/admin/login') return null;

  const handleSignOut = async () => {
    const supabase = createAdminBrowserClient();
    await supabase.auth.signOut();
    router.push('/admin/login');
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container mx-auto flex h-14 items-center justify-between px-6 md:px-8">
        <div className="flex items-center gap-6">
          <Link href="/admin" className="font-bold flex items-center gap-2">
            <span className="text-xl font-orbitron tracking-tight">CH Pro</span>
            <span className="text-sm font-normal text-muted-foreground hidden sm:inline-block">Admin</span>
          </Link>
          <nav className="flex items-center gap-4 text-sm">
            {navItems.map((item) => {
              const isActive = pathname === item.href || (pathname.startsWith(item.href) && item.href !== '/admin');
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`transition-colors hover:text-primary ${
                    isActive ? 'text-primary font-medium border-b-2 border-primary py-4 -mb-4' : 'text-muted-foreground'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="sm" onClick={handleSignOut} className="gap-2">
            <LogOut className="h-4 w-4" />
            <span className="hidden sm:inline-block">Sign Out</span>
          </Button>
        </div>
      </div>
    </header>
  );
}
