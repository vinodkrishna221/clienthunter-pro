import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { cn } from '@/lib/utils';
import type { LucideIcon } from 'lucide-react';

interface StatsCardProps {
  title: string;
  value: number | string;
  icon: LucideIcon;
  description?: string;
  accentColor?: string;
}

export function StatsCard({
  title,
  value,
  icon: Icon,
  description,
  accentColor = 'text-primary',
}: StatsCardProps) {
  return (
    <Card className="border-border/50 bg-card/80 backdrop-blur-sm transition-all duration-300 hover:border-primary/30 hover:shadow-[0_0_20px_hsl(36_100%_50%/0.1)]">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="font-display text-xs font-semibold tracking-widest text-muted-foreground">
          {title}
        </CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground/60" />
      </CardHeader>
      <CardContent>
        <div className={cn('text-3xl font-bold tracking-tight', accentColor)}>
          {typeof value === 'number' ? value.toLocaleString() : value}
        </div>
        {description && (
          <p className="mt-1 text-[11px] tracking-wide text-muted-foreground/60">
            {description}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
