'use client';

import type { ReactNode } from 'react';
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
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

  // Ref to track if the initial session has been processed
  const initializedRef = useRef(false);
  // Ref to track the current profile fetch to avoid duplicates
  const fetchingProfileForRef = useRef<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    let supabase: ReturnType<typeof createAdminBrowserClient>;
    try {
      supabase = createAdminBrowserClient();
    } catch (err) {
      console.error('[AuthProvider] Failed to create Supabase client:', err);
      setIsLoading(false);
      return;
    }

    /**
     * Single auth path — onAuthStateChange.
     *
     * With @supabase/ssr's createBrowserClient, the listener fires
     * immediately on registration with the current session state
     * (INITIAL_SESSION in v2.x, or SIGNED_IN if a session exists).
     * This eliminates the race between getSession() and the listener.
     */
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (_event: AuthChangeEvent, session: Session | null) => {
        if (!isMounted) return;

        const currentUser = session?.user ?? null;
        setUser(currentUser);

        if (currentUser) {
          // Skip duplicate profile fetches for the same user
          if (fetchingProfileForRef.current === currentUser.id) {
            // Profile fetch already in flight for this user — just end loading
            if (!initializedRef.current) {
              initializedRef.current = true;
              setIsLoading(false);
            }
            return;
          }

          fetchingProfileForRef.current = currentUser.id;

          try {
            const { data } = await supabase
              .from('user_profiles')
              .select('*')
              .eq('user_id', currentUser.id)
              .single();

            if (isMounted) {
              setProfile(data);
            }
          } catch (err) {
            console.error('[AuthProvider] Profile fetch error:', err);
          } finally {
            if (isMounted) {
              fetchingProfileForRef.current = null;
            }
          }
        } else {
          // No user — clear profile
          setProfile(null);
          fetchingProfileForRef.current = null;
        }

        // Mark initialization complete (only matters on first event)
        if (isMounted && !initializedRef.current) {
          initializedRef.current = true;
          setIsLoading(false);
        }
      }
    );

    // Safety fallback — if no auth event fires within 8s, stop loading
    const safetyTimeout = setTimeout(() => {
      if (isMounted && !initializedRef.current) {
        console.warn('[AuthProvider] No auth event received within 8s — forcing isLoading=false');
        initializedRef.current = true;
        setIsLoading(false);
      }
    }, 8000);

    return () => {
      isMounted = false;
      clearTimeout(safetyTimeout);
      subscription.unsubscribe();
    };
  }, []);

  const signOut = useCallback(async () => {
    try {
      const supabase = createAdminBrowserClient();
      await supabase.auth.signOut();
    } catch (err) {
      console.error('[AuthProvider] Sign out error:', err);
    }
    setUser(null);
    setProfile(null);
    window.location.href = '/login';
  }, []);

  return (
    <AuthContext.Provider value={{ user, profile, isLoading, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);

