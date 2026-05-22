'use client';

import { useState, useEffect, useCallback } from 'react';
import { getVoiceStats } from '@/lib/voice-api';
import type { VoiceStats } from '@/lib/voice-api';

interface UseVoiceStatsResult {
  stats: VoiceStats | null;
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

export function useVoiceStats(): UseVoiceStatsResult {
  const [stats, setStats] = useState<VoiceStats | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStats = useCallback(async (cancelled: { value: boolean }) => {
    setLoading(true);
    setError(null);
    try {
      const data = await getVoiceStats();
      if (!cancelled.value) {
        setStats(data);
      }
    } catch (err) {
      if (!cancelled.value) {
        setError(err instanceof Error ? err.message : 'Failed to load stats');
      }
    } finally {
      if (!cancelled.value) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const cancelled = { value: false };
    fetchStats(cancelled);
    return () => {
      cancelled.value = true;
    };
  }, [fetchStats]);

  const refetch = useCallback(() => {
    getVoiceStats()
      .then(setStats)
      .catch((err) =>
        setError(err instanceof Error ? err.message : 'Failed to load stats'),
      );
  }, []);

  return { stats, loading, error, refetch };
}
