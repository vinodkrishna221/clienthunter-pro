// ── Waitlist ──────────────────────────────────────────────

export type BusinessType =
  | 'web_design'
  | 'digital_marketing'
  | 'seo_agency'
  | 'social_media'
  | 'content_creation'
  | 'other';

export type RevenueRange = '0-1k' | '1k-5k' | '5k-10k' | '10k-25k' | '25k+';

export type ClientAcquisitionMethod =
  | 'cold_email'
  | 'referrals'
  | 'social_media'
  | 'paid_ads'
  | 'networking_events'
  | 'freelance_platforms'
  | 'other';

export type ReferralSource =
  | 'twitter_x'
  | 'linkedin'
  | 'youtube'
  | 'friend_colleague'
  | 'google_search'
  | 'other';

export type WaitlistStatus = 'pending' | 'approved' | 'rejected';

export interface WaitlistSubmission {
  id: string;
  full_name: string;
  email: string;
  business_type: BusinessType;
  location: string;
  revenue_range: RevenueRange;
  client_acquisition_methods: ClientAcquisitionMethod[];
  biggest_pain_point: string;
  referral_source: ReferralSource;
  status: WaitlistStatus;
  rejection_reason: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface WaitlistFormData {
  fullName: string;
  email: string;
  businessType: BusinessType;
  location: string;
  revenueRange: RevenueRange;
  clientAcquisitionMethods: ClientAcquisitionMethod[];
  biggestPainPoint: string;
  referralSource: ReferralSource;
}

// ── User Profiles ─────────────────────────────────────────

export type UserStatus = 'active' | 'suspended' | 'deleted';

export interface UserProfile {
  id: string;
  user_id: string;
  full_name: string;
  email: string;
  business_type: BusinessType;
  location: string | null;
  revenue_range: RevenueRange | null;
  status: UserStatus;
  suspended_reason: string | null;
  waitlist_submission_id: string | null;
  byok_configured: boolean;
  approved_at: string;
  last_login_at: string | null;
  created_at: string;
  updated_at: string;
}

// ── Usage ─────────────────────────────────────────────────

export interface UserUsage {
  id: string;
  user_id: string;
  scrape_count: number;
  pipeline_run_count: number;
  call_count: number;
  email_sent_count: number;
  whatsapp_sent_count: number;
  last_active_at: string | null;
  created_at: string;
  updated_at: string;
}

// ── Admin Actions ─────────────────────────────────────────

export type AdminAction =
  | 'approve_user'
  | 'reject_user'
  | 'suspend_user'
  | 'reactivate_user'
  | 'delete_user'
  | 'update_user'
  | 'view_user';

export interface AdminActionLog {
  id: string;
  admin_id: string;
  action: AdminAction;
  target_user_id: string | null;
  target_email: string | null;
  metadata: Record<string, unknown>;
  ip_address: string | null;
  created_at: string;
}
