'use client';

import { useState } from 'react';
import { getAdminSupabase } from '@/lib/admin-supabase';
import { CheckCircle2, ArrowRight, Loader2 } from 'lucide-react';
import { MagneticButton } from '../components/MagneticButton';
import { notifyWaitlistJoined } from './actions';
import './waitlist.css';

type FormStatus = 'idle' | 'submitting' | 'success' | 'error' | 'duplicate';

export function WaitlistForm() {
  const [status, setStatus] = useState<FormStatus>('idle');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Form State
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [businessType, setBusinessType] = useState('');
  const [location, setLocation] = useState('');
  const [revenueRange, setRevenueRange] = useState('');
  const [clientAcquisitionMethods, setClientAcquisitionMethods] = useState<string[]>([]);
  const [biggestPainPoint, setBiggestPainPoint] = useState('');
  const [referralSource, setReferralSource] = useState('');

  const acquisitionOptions = [
    { value: 'cold_email', label: 'Cold Email' },
    { value: 'referrals', label: 'Referrals' },
    { value: 'social_media', label: 'Social Media' },
    { value: 'paid_ads', label: 'Paid Ads' },
    { value: 'networking_events', label: 'Networking Events' },
    { value: 'freelance_platforms', label: 'Freelance Platforms' },
    { value: 'other', label: 'Other' }
  ];

  const handleCheckboxChange = (value: string) => {
    setClientAcquisitionMethods(prev => 
      prev.includes(value) ? prev.filter(v => v !== value) : [...prev, value]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (clientAcquisitionMethods.length === 0) {
      setErrorMsg('Please select at least one client acquisition method.');
      return;
    }
    
    setErrorMsg(null);
    setStatus('submitting');

    const supabase = getAdminSupabase();

    const { error } = await supabase
      .from('waitlist_submissions')
      .insert([
        {
          full_name: fullName,
          email,
          business_type: businessType,
          location,
          revenue_range: revenueRange,
          client_acquisition_methods: clientAcquisitionMethods,
          biggest_pain_point: biggestPainPoint,
          referral_source: referralSource,
          status: 'pending',
        },
      ]);

    if (error) {
      console.error('Waitlist submission error:', error);
      if (error.code === '23505') { // Unique violation
        setStatus('duplicate');
      } else {
        setStatus('error');
        setErrorMsg('An error occurred while joining the waitlist.');
      }
    } else {
      setStatus('success');
      // Send the welcome email
      notifyWaitlistJoined(email, fullName).catch(console.error);
    }
  };

  if (status === 'success') {
    return (
      <div className="dm-card-glass p-8 text-center dm-fade-in-up" style={{ maxWidth: '32rem', margin: '0 auto' }}>
        <div className="flex justify-center mb-6">
          <div className="w-16 h-16 rounded-full bg-[var(--dm-accent-sage)]/20 flex items-center justify-center border border-[var(--dm-accent-sage)]/40">
            <CheckCircle2 className="w-8 h-8 text-[var(--dm-accent-sage)]" style={{ animation: 'dm-success-check 0.5s ease-out forwards' }} />
          </div>
        </div>
        <h2 className="text-[var(--dm-text-2xl)] font-bold text-[var(--dm-text-primary)] mb-4" style={{ fontFamily: 'var(--dm-font-display)' }}>
          You&apos;re on the list.
        </h2>
        <p className="text-[var(--dm-text-body)] mb-8">
          Thanks for applying! Our team is reviewing your details. If you haven&apos;t booked your 1-on-1 demo yet, schedule one below to skip the queue and secure early access.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <MagneticButton href="/" variant="outlined" className="w-full sm:w-auto">
            Return to Home
          </MagneticButton>
          <MagneticButton href="/book-demo" variant="filled" className="w-full sm:w-auto">
            Book a Demo
          </MagneticButton>
        </div>
      </div>
    );
  }

  if (status === 'duplicate') {
    return (
      <div className="dm-card-glass p-8 text-center dm-fade-in-up" style={{ maxWidth: '32rem', margin: '0 auto' }}>
        <h2 className="text-[var(--dm-text-xl)] font-bold text-[var(--dm-text-primary)] mb-4" style={{ fontFamily: 'var(--dm-font-display)' }}>
          You&apos;ve already applied!
        </h2>
        <p className="text-[var(--dm-text-body)] mb-8">
          Our team is currently reviewing your profile. If you haven&apos;t had a chance to book your demo yet, schedule your session now to fast-track your onboarding.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <MagneticButton href="/" variant="outlined" className="w-full sm:w-auto">
            Return to Home
          </MagneticButton>
          <MagneticButton href="/book-demo" variant="filled" className="w-full sm:w-auto">
            Book a Demo
          </MagneticButton>
        </div>
      </div>
    );
  }

  return (
    <div className="dm-card-glass p-6 md:p-10 w-full max-w-2xl mx-auto dm-fade-in-up relative overflow-hidden">
      <div className="mb-8 text-center">
        <h2 className="text-[var(--dm-text-2xl)] font-bold text-[var(--dm-text-primary)] mb-2" style={{ fontFamily: 'var(--dm-font-display)' }}>
          Apply for Early Access
        </h2>
        <p className="text-[var(--dm-text-muted)] text-sm" style={{ fontFamily: 'var(--dm-font-body)' }}>
          Join 200+ agency owners already on the waitlist
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label htmlFor="fullName" className="block text-sm font-medium text-[var(--dm-text-primary)] mb-2">
              Full Name *
            </label>
            <input
              id="fullName"
              type="text"
              required
              minLength={2}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="dm-input"
              placeholder="Jane Doe"
            />
          </div>
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-[var(--dm-text-primary)] mb-2">
              Email Address *
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="dm-input"
              placeholder="you@agency.com"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label htmlFor="businessType" className="block text-sm font-medium text-[var(--dm-text-primary)] mb-2">
              Business Type / Industry *
            </label>
            <select
              id="businessType"
              required
              value={businessType}
              onChange={(e) => setBusinessType(e.target.value)}
              className="dm-select"
            >
              <option value="" disabled>Select industry</option>
              <option value="web_design">Web Design</option>
              <option value="digital_marketing">Digital Marketing</option>
              <option value="seo_agency">SEO Agency</option>
              <option value="social_media">Social Media</option>
              <option value="content_creation">Content Creation</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div>
            <label htmlFor="location" className="block text-sm font-medium text-[var(--dm-text-primary)] mb-2">
              Location / City *
            </label>
            <input
              id="location"
              type="text"
              required
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="dm-input"
              placeholder="New York, NY"
            />
          </div>
        </div>

        <div>
          <label htmlFor="revenueRange" className="block text-sm font-medium text-[var(--dm-text-primary)] mb-2">
            Monthly Revenue Range *
          </label>
          <select
            id="revenueRange"
            required
            value={revenueRange}
            onChange={(e) => setRevenueRange(e.target.value)}
            className="dm-select"
          >
            <option value="" disabled>Select range</option>
            <option value="0-1k">$0–1k</option>
            <option value="1k-5k">$1k–5k</option>
            <option value="5k-10k">$5k–10k</option>
            <option value="10k-25k">$10k–25k</option>
            <option value="25k+">$25k+</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-[var(--dm-text-primary)] mb-2">
            How do you find clients? * (Select all that apply)
          </label>
          <div className="dm-checkbox-group">
            {acquisitionOptions.map(option => (
              <label key={option.value} className="dm-checkbox-label">
                <input
                  type="checkbox"
                  checked={clientAcquisitionMethods.includes(option.value)}
                  onChange={() => handleCheckboxChange(option.value)}
                  className="hidden" // Hiding default checkbox, using the label styling instead
                />
                {option.label}
              </label>
            ))}
          </div>
        </div>

        <div>
          <label htmlFor="biggestPainPoint" className="block text-sm font-medium text-[var(--dm-text-primary)] mb-2">
            Biggest pain point *
          </label>
          <textarea
            id="biggestPainPoint"
            required
            maxLength={200}
            value={biggestPainPoint}
            onChange={(e) => setBiggestPainPoint(e.target.value)}
            className="dm-textarea"
            placeholder="Tell us what's holding your agency back..."
          />
          <div className={`dm-char-counter ${biggestPainPoint.length >= 200 ? 'dm-char-counter-warn' : ''}`}>
            {biggestPainPoint.length}/200
          </div>
        </div>

        <div>
          <label htmlFor="referralSource" className="block text-sm font-medium text-[var(--dm-text-primary)] mb-2">
            How did you hear about us? *
          </label>
          <select
            id="referralSource"
            required
            value={referralSource}
            onChange={(e) => setReferralSource(e.target.value)}
            className="dm-select"
          >
            <option value="" disabled>Select source</option>
            <option value="twitter_x">Twitter/X</option>
            <option value="linkedin">LinkedIn</option>
            <option value="youtube">YouTube</option>
            <option value="friend_colleague">Friend/Colleague</option>
            <option value="google_search">Google Search</option>
            <option value="other">Other</option>
          </select>
        </div>

        {status === 'error' && errorMsg && (
          <div className="p-4 bg-[var(--dm-accent-coral)]/10 border border-[var(--dm-accent-coral)]/30 rounded-lg text-[var(--dm-accent-coral)] text-sm dm-fade-in">
            {errorMsg}
          </div>
        )}

        <div className="pt-4">
          <button
            type="submit"
            disabled={status === 'submitting'}
            className="w-full px-6 py-4 rounded-full font-bold text-base hover:shadow-[var(--dm-shadow-glow-amber)] transition-all flex items-center justify-center gap-2 relative overflow-hidden group disabled:opacity-70 disabled:cursor-not-allowed"
            style={{ 
              fontFamily: 'var(--dm-font-display)',
              background: 'var(--dm-gradient-primary)',
              color: 'var(--dm-bg)'
            }}
          >
            {status === 'submitting' ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <>
                Submit Application
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
