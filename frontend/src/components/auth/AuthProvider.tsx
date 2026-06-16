'use client';

import type { ReactNode } from 'react';
import { createContext, useContext, useEffect, useState } from 'react';
import { createAdminBrowserClient } from '@/lib/admin-supabase-browser';
import type { User, AuthChangeEvent, Session } from '@supabase/supabase-js';
import type { UserProfile } from '@/types/admin';

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  isLoading: boolean;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  profile: null,
  isLoading: true,
  signOut: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    console.log('[AuthProvider] Mount effect triggered');

    let supabase: ReturnType<typeof createAdminBrowserClient>;
    try {
      supabase = createAdminBrowserClient();
    } catch (err) {
      console.error('[AuthProvider] Failed to create Supabase client:', err);
      setIsLoading(false);
      return;
    }

    // ─── PATH 1: Explicit mount-time session read ──────────────────────────
    const initializeAuth = async () => {
      console.log('[AuthProvider] initializeAuth started');
      const timeoutId = setTimeout(() => {
        if (isMounted) {
          console.warn('[AuthProvider] getSession timed out after 5s! Forcing isLoading = false to prevent permanent spinner hang');
          setIsLoading(false);
        }
      }, 5000); // 5-second safety fallback timeout

      try {
        console.log('[AuthProvider] Calling getSession()...');
        const { data: { session } } = await supabase.auth.getSession();
        clearTimeout(timeoutId);
        console.log('[AuthProvider] getSession() resolved. Session present:', !!session);

        if (!isMounted) {
          console.log('[AuthProvider] initializeAuth: Component unmounted, skipping state updates');
          return;
        }

        const currentUser = session?.user ?? null;
        setUser(currentUser);

        if (currentUser) {
          console.log('[AuthProvider] User authenticated, fetching profile for:', currentUser.id);
          // Fire-and-forget: do not block isLoading on the DB round-trip
          (async () => {
            try {
              const { data } = await supabase
                .from('user_profiles')
                .select('*')
                .eq('user_id', currentUser.id)
                .single();
              if (isMounted) {
                console.log('[AuthProvider] Profile loaded successfully');
                setProfile(data);
              }
            } catch (err) {
              console.error('[AuthProvider] init profile fetch error:', err);
            }
          })();
        } else {
          console.log('[AuthProvider] No authenticated user session found');
          setProfile(null);
        }
      } catch (err) {
        clearTimeout(timeoutId);
        console.error('[AuthProvider] init error:', err);
      } finally {
        if (isMounted) {
          console.log('[AuthProvider] initializeAuth complete: setting isLoading = false');
          setIsLoading(false);
        }
      }
    };

    initializeAuth();

    // ─── PATH 2: Future auth state changes only ────────────────────────────
    console.log('[AuthProvider] Registering onAuthStateChange listener...');
    let subscription: { unsubscribe: () => void } | null = null;
    try {
      const { data } = supabase.auth.onAuthStateChange(
        async (event: AuthChangeEvent, session: Session | null) => {
          console.log('[AuthProvider] onAuthStateChange event fired:', event, 'Session present:', !!session);
          if (
            event !== 'SIGNED_IN' &&
            event !== 'SIGNED_OUT' &&
            event !== 'USER_UPDATED' &&
            event !== 'TOKEN_REFRESHED'
          ) {
            console.log('[AuthProvider] onAuthStateChange: Event ignored for profile fetch');
            return;
          }

          const currentUser = session?.user ?? null;
          if (isMounted) setUser(currentUser);

          if (currentUser) {
            console.log('[AuthProvider] Auth state changed: fetching profile for:', currentUser.id);
            try {
              const { data } = await supabase
                .from('user_profiles')
                .select('*')
                .eq('user_id', currentUser.id)
                .single();
              if (isMounted) setProfile(data);
            } catch (err) {
              console.error('[AuthProvider] change profile fetch error:', err);
            }
          } else {
            if (isMounted) setProfile(null);
          }

          if (isMounted) {
            console.log('[AuthProvider] Auth state change complete: setting isLoading = false');
            setIsLoading(false);
          }
        }
      );
      subscription = data.subscription;
    } catch (err) {
      console.error('[AuthProvider] Failed to register onAuthStateChange:', err);
    }

    return () => {
      console.log('[AuthProvider] Unmount cleanup triggered');
      isMounted = false;
      if (subscription) {
        try {
          subscription.unsubscribe();
        } catch (err) {
          console.error('[AuthProvider] Failed to unsubscribe:', err);
        }
      }
    };
  }, []);

  const signOut = async () => {
    const supabase = createAdminBrowserClient();
    await supabase.auth.signOut();
    setUser(null);
    setProfile(null);
    window.location.href = '/login';
  };

  return (
    <AuthContext.Provider value={{ user, profile, isLoading, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
