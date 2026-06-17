'use client';

import type { ReactNode } from 'react';
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { createAdminBrowserClient } from '@/lib/admin-supabase-browser';
import type { User, Session, AuthChangeEvent } from '@supabase/supabase-js';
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

  // Guards to prevent duplicate work
  const initializedRef = useRef(false);
  const fetchingProfileForRef = useRef<string | null>(null);

  /**
   * Fetch the user profile from Supabase.
   * Uses a ref guard to prevent concurrent fetches for the same user.
   */
  const fetchProfile = useCallback(async (userId: string) => {
    if (fetchingProfileForRef.current === userId) return;
    fetchingProfileForRef.current = userId;

    try {
      const supabase = createAdminBrowserClient();
      const { data } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('user_id', userId)
        .single();
      setProfile(data);
    } catch (err) {
      console.error('[AuthProvider] Profile fetch error:', err);
    } finally {
      fetchingProfileForRef.current = null;
    }
  }, []);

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
     * Strategy: Use BOTH getSession() AND onAuthStateChange.
     *
     * - getSession() provides the initial session synchronously from cookies.
     *   This ensures we don't miss the session even if onAuthStateChange
     *   fires before our listener is registered (which happens with cached
     *   @supabase/ssr clients).
     *
     * - onAuthStateChange handles subsequent session changes (token refresh,
     *   sign-out, sign-in from another tab).
     *
     * The initializedRef guard ensures only the first successful path
     * (whichever resolves first) sets loading=false.
     */

    // 1) Proactive session check
    supabase.auth.getSession().then(({ data }: { data: { session: Session | null } }) => {
      if (!isMounted) return;

      const session = data?.session;
      const currentUser = session?.user ?? null;

      if (currentUser) {
        setUser(currentUser);
        fetchProfile(currentUser.id);
      }

      // Mark as initialized (first path wins)
      if (!initializedRef.current) {
        initializedRef.current = true;
        setIsLoading(false);
      }
    }).catch((err: any) => {
      console.error('[AuthProvider] getSession error:', err);
      if (isMounted && !initializedRef.current) {
        initializedRef.current = true;
        setIsLoading(false);
      }
    });

    // 2) Auth state change listener for ongoing updates
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (_event: AuthChangeEvent, session: Session | null) => {
        if (!isMounted) return;

        const currentUser = session?.user ?? null;
        setUser(currentUser);

        if (currentUser) {
          await fetchProfile(currentUser.id);
        } else {
          setProfile(null);
        }

        // Mark as initialized (first path wins)
        if (isMounted && !initializedRef.current) {
          initializedRef.current = true;
          setIsLoading(false);
        }
      }
    );

    // 3) Safety fallback — if nothing resolved within 8s
    const safetyTimeout = setTimeout(() => {
      if (isMounted && !initializedRef.current) {
        console.warn('[AuthProvider] No auth resolved within 8s — forcing isLoading=false');
        initializedRef.current = true;
        setIsLoading(false);
      }
    }, 8000);

    return () => {
      isMounted = false;
      clearTimeout(safetyTimeout);
      subscription.unsubscribe();
    };
  }, [fetchProfile]);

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
