'use client';

import type { ReactNode } from 'react';
import { createContext, useContext, useEffect, useState } from 'react';
import { createAdminBrowserClient } from '@/lib/admin-supabase-browser';
import type { User } from '@supabase/supabase-js';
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
    const supabase = createAdminBrowserClient();
    let isMounted = true;

    // ─── PATH 1: Explicit mount-time session read ──────────────────────────
    // getSession() reads ONLY from local storage / cookies.
    // It does NOT make a network call and does NOT acquire a Web Lock.
    // This guarantees isLoading resolves even when INITIAL_SESSION fires
    // before our onAuthStateChange listener is registered.
    const initializeAuth = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!isMounted) return;

        const currentUser = session?.user ?? null;
        setUser(currentUser);

        if (currentUser) {
          // Fire-and-forget: do not block isLoading on the DB round-trip
          (async () => {
            try {
              const { data } = await supabase
                .from('user_profiles')
                .select('*')
                .eq('user_id', currentUser.id)
                .single();
              if (isMounted) setProfile(data);
            } catch (err) {
              console.error('[AuthProvider] init profile fetch:', err);
            }
          })();
        } else {
          setProfile(null);
        }
      } catch (err) {
        console.error('[AuthProvider] init error:', err);
      } finally {
        // CRITICAL: Always unblock the UI regardless of success or failure.
        // This is the guarantee that the spinner can never get permanently stuck.
        if (isMounted) setIsLoading(false);
      }
    };

    initializeAuth();

    // ─── PATH 2: Future auth state changes only ────────────────────────────
    // INITIAL_SESSION is deliberately ignored here because PATH 1 already
    // handles it. Listening to it here would cause a double profile fetch
    // and a redundant setIsLoading(false) call.
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (
          event !== 'SIGNED_IN' &&
          event !== 'SIGNED_OUT' &&
          event !== 'USER_UPDATED' &&
          event !== 'TOKEN_REFRESHED'
        ) return;

        const currentUser = session?.user ?? null;
        if (isMounted) setUser(currentUser);

        if (currentUser) {
          try {
            const { data } = await supabase
              .from('user_profiles')
              .select('*')
              .eq('user_id', currentUser.id)
              .single();
            if (isMounted) setProfile(data);
          } catch (err) {
            console.error('[AuthProvider] change profile fetch:', err);
          }
        } else {
          if (isMounted) setProfile(null);
        }

        if (isMounted) setIsLoading(false);
      }
    );

    return () => {
      isMounted = false;
      subscription.unsubscribe();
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
