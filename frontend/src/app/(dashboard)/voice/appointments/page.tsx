'use client';

import { useState, useEffect, useCallback } from 'react';
import { toast } from 'sonner';
import { Calendar, RefreshCw, X, Loader2, CalendarX, AlertTriangle } from 'lucide-react';
import { getAppointments, cancelAppointment, type Appointment } from '@/lib/voice-api';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { cn } from '@/lib/utils';

function formatDateTime(date: string, time: string): string {
  return `${date}  ${time}`;
}

function StatusBadge({ status }: { status: string }) {
  const key = status.toLowerCase();
  let cls = '';
  if (['booked', 'confirmed', 'scheduled'].includes(key)) {
    cls = 'bg-accent/15 text-accent border border-accent/30';
  } else if (['cancelled', 'canceled', 'rejected'].includes(key)) {
    cls = 'bg-destructive/15 text-destructive border border-destructive/30';
  } else if (key === 'pending') {
    cls = 'bg-primary/10 text-primary border border-primary/20';
  } else {
    cls = 'bg-muted/30 text-muted-foreground border border-muted/50';
  }
  return (
    <Badge variant="outline" className={cn('font-mono text-[10px] tracking-wider uppercase', cls)}>
      {status.replace(/_/g, ' ')}
    </Badge>
  );
}

function SkeletonCard() {
  return (
    <Card className="border-border/50 bg-card/50">
      <CardHeader className="space-y-2 pb-3">
        <div className="h-5 w-3/4 animate-pulse rounded bg-muted" />
        <div className="h-3 w-1/2 animate-pulse rounded bg-muted" />
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="h-3 w-full animate-pulse rounded bg-muted" />
        <div className="h-3 w-2/3 animate-pulse rounded bg-muted" />
        <div className="h-3 w-1/3 animate-pulse rounded bg-muted" />
        <div className="h-8 w-full animate-pulse rounded bg-muted mt-4" />
      </CardContent>
    </Card>
  );
}

interface AppointmentCardProps {
  appointment: Appointment;
  onCancelled: (id: string) => void;
}

function AppointmentCard({ appointment, onCancelled }: AppointmentCardProps) {
  const [cancelling, setCancelling] = useState(false);
  const isCancelled =
    appointment.status.toLowerCase() === 'cancelled' ||
    appointment.status.toLowerCase() === 'canceled';

  const handleCancel = async () => {
    if (!window.confirm(`Cancel appointment for ${appointment.name}? This cannot be undone.`)) return;
    setCancelling(true);
    try {
      await cancelAppointment(appointment.id);
      onCancelled(appointment.id);
      toast.success(`Appointment for ${appointment.name} cancelled`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to cancel appointment');
    } finally {
      setCancelling(false);
    }
  };

  return (
    <Card className={cn(
      'border-border/50 bg-card/50 backdrop-blur-sm transition-all duration-300',
      'hover:border-primary/20 hover:shadow-[0_0_16px_hsl(36_100%_50%/0.06)]',
      isCancelled && 'opacity-60',
    )}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <p className="font-bold uppercase tracking-wide text-foreground text-sm leading-tight">
            {appointment.name}
          </p>
          <StatusBadge status={appointment.status} />
        </div>
        <p className="font-mono text-xs text-muted-foreground">{appointment.phone}</p>
      </CardHeader>
      <CardContent className="space-y-3 pt-0">
        <div className="flex items-center gap-2">
          <Calendar className="h-3.5 w-3.5 shrink-0 text-primary/60" />
          <span className="font-mono text-sm text-primary font-medium">
            {formatDateTime(appointment.date, appointment.time)}
          </span>
        </div>
        <div className="flex items-start gap-2">
          <span className="font-display text-[10px] tracking-widest text-muted-foreground/60 uppercase shrink-0">SERVICE</span>
          <span className="font-mono text-xs text-foreground/80">{appointment.service || '—'}</span>
        </div>
        {appointment.calcom_booking_uid && (
          <div className="flex items-start gap-2">
            <span className="font-display text-[10px] tracking-widest text-muted-foreground/40 uppercase shrink-0">UID</span>
            <span className="font-mono text-[10px] text-muted-foreground/50 break-all">{appointment.calcom_booking_uid}</span>
          </div>
        )}
        <p className="font-mono text-[10px] text-muted-foreground/40">
          Created: {new Date(appointment.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}
        </p>
        {!isCancelled && (
          <Button
            variant="outline" size="sm" onClick={handleCancel} disabled={cancelling}
            className="mt-2 w-full font-display text-[10px] tracking-wider border-destructive/40 text-destructive hover:bg-destructive/10"
          >
            {cancelling ? (
              <><Loader2 className="mr-1.5 h-3 w-3 animate-spin" />CANCELLING…</>
            ) : (
              <><X className="mr-1.5 h-3 w-3" />CANCEL BOOKING</>
            )}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

export default function AppointmentsPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  const fetchAppointments = useCallback(async (date?: string) => {
    setLoading(true);
    setError(null);
    try {
      const data = await getAppointments(date || undefined);
      setAppointments(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load appointments');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchAppointments(selectedDate || undefined);
  }, [selectedDate, refreshKey, fetchAppointments]);

  const handleCancelled = (id: string) => {
    setAppointments((prev) => prev.map((a) => a.id === id ? { ...a, status: 'cancelled' } : a));
  };

  return (
    <div className="flex-1 space-y-6 pb-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-wider text-foreground">APPOINTMENTS</h1>
          <p className="mt-1 font-mono text-xs tracking-wide text-muted-foreground">VOICE AGENT BOOKINGS &amp; SCHEDULING CALENDAR</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Calendar className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground/60" />
            <input
              type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)}
              className="h-9 rounded-md border border-border/50 bg-muted/30 pl-9 pr-3 font-mono text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary/50 transition-colors"
            />
          </div>
          {selectedDate && (
            <Button variant="ghost" size="sm" onClick={() => setSelectedDate('')} className="h-9 px-2 text-muted-foreground hover:text-foreground">
              <X className="h-3.5 w-3.5" />
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={() => setRefreshKey((k) => k + 1)} disabled={loading} className="font-display text-xs tracking-wider border-border/50">
            <RefreshCw className={cn('mr-1.5 h-3.5 w-3.5', loading && 'animate-spin')} />
            REFRESH
          </Button>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-3 rounded-lg border border-destructive/50 bg-destructive/10 p-4">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
          <div className="space-y-2">
            <p className="font-mono text-sm text-destructive">{error}</p>
            <Button variant="outline" size="sm" onClick={() => setRefreshKey((k) => k + 1)} className="font-display text-xs tracking-wider">RETRY</Button>
          </div>
        </div>
      )}

      {selectedDate && !loading && (
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs text-muted-foreground">SHOWING:</span>
          <Badge variant="outline" className="font-mono text-xs border-primary/30 bg-primary/10 text-primary">{selectedDate}</Badge>
          <span className="font-mono text-xs text-muted-foreground">· {appointments.length} result{appointments.length !== 1 ? 's' : ''}</span>
        </div>
      )}

      {loading && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
      )}

      {!loading && !error && appointments.length === 0 && (
        <div className="flex flex-col items-center gap-4 rounded-lg border border-border/30 bg-card/30 py-20">
          <CalendarX className="h-12 w-12 text-muted-foreground/20" />
          <div className="space-y-1 text-center">
            <p className="font-display text-xs tracking-widest text-muted-foreground">NO APPOINTMENTS SCHEDULED</p>
            <p className="max-w-sm font-mono text-xs text-muted-foreground/60 text-center leading-relaxed">
              Successful voice calling pitches will record bookings here.
            </p>
          </div>
        </div>
      )}

      {!loading && appointments.length > 0 && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {appointments.map((appt) => (
            <AppointmentCard key={appt.id} appointment={appt} onCancelled={handleCancelled} />
          ))}
        </div>
      )}

      {!loading && !error && appointments.length > 0 && (
        <p className="font-mono text-[10px] tracking-widest text-muted-foreground/40 text-right">
          {appointments.length} BOOKING{appointments.length !== 1 ? 'S' : ''} TOTAL
        </p>
      )}
    </div>
  );
}
