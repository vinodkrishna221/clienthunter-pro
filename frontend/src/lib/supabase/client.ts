'use client';

/**
 * Unified browser-side Supabase client.
 *
 * All dashboard pages (leads, pipeline, templates, etc.) import from this
 * file. Previously this created a *separate* client using credentials from
 * localStorage (settings-manager), which pointed to a potentially different
 * Supabase project than the one used for auth — causing data queries to
 * fail silently while auth succeeded.
 *
 * Now we re-export the admin browser client so there is a single Supabase
 * client for both auth AND data across the entire browser runtime.
 */
import { createAdminBrowserClient } from '@/lib/admin-supabase-browser';

export const createClientSupabaseClient = createAdminBrowserClient;


