'use client';

import { useState, useEffect } from 'react';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { PhoneOutgoing, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  dispatchCall,
  getAgentProfiles,
  type AgentProfile,
} from '@/lib/voice-api';

// ── Page ──────────────────────────────────────────────────

export default function SingleCallPage() {
  // ── Form state ──────────────────────────────────────────
  const [phone, setPhone] = useState('');
  const [leadName, setLeadName] = useState('there');
  const [businessName, setBusinessName] = useState('our company');
  const [serviceType, setServiceType] = useState('our service');
  const [agentProfileId, setAgentProfileId] = useState('');
  const [useCustomPrompt, setUseCustomPrompt] = useState(false);
  const [customPrompt, setCustomPrompt] = useState('');

  // ── Agent profiles ──────────────────────────────────────
  const [profiles, setProfiles] = useState<AgentProfile[]>([]);
  const [profilesLoading, setProfilesLoading] = useState(true);

  // ── Dispatch state ──────────────────────────────────────
  const [dispatching, setDispatching] = useState(false);

  // ── Load agent profiles on mount ────────────────────────
  useEffect(() => {
    async function loadProfiles() {
      try {
        const data = await getAgentProfiles();
        setProfiles(data);
      } catch {
        // Non-critical — dropdown will just show "Use Default"
      } finally {
        setProfilesLoading(false);
      }
    }
    loadProfiles();
  }, []);

  // ── Validation ──────────────────────────────────────────
  const isPhoneValid = phone.trim().startsWith('+') && phone.trim().length >= 8;

  // ── Dispatch handler ────────────────────────────────────
  const handleDispatch = async () => {
    if (!isPhoneValid) {
      toast.error('Phone number must be in E.164 format (e.g. +919876543210)');
      return;
    }

    setDispatching(true);
    try {
      const payload: Parameters<typeof dispatchCall>[0] = {
        phone: phone.trim(),
        lead_name: leadName.trim() || 'there',
        business_name: businessName.trim() || 'our company',
        service_type: serviceType.trim() || 'our service',
      };

      if (agentProfileId) {
        payload.agent_profile_id = agentProfileId;
      }

      if (useCustomPrompt && customPrompt.trim()) {
        payload.system_prompt = customPrompt.trim();
      }

      const result = await dispatchCall(payload);
      toast.success(
        `AI Agent dispatched to ${phone.trim()} — Room: ${result.room}`,
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Call dispatch failed';
      toast.error(`Dispatch failed: ${msg}`);
    } finally {
      setDispatching(false);
    }
  };

  // ── Render ──────────────────────────────────────────────

  return (
    <div className="flex-1 space-y-6 pb-10">
      {/* Page Header */}
      <div>
        <h1 className="font-display text-3xl font-bold tracking-wider text-foreground">
          SINGLE CALL
        </h1>
        <p className="mt-1 font-mono text-xs tracking-wide text-muted-foreground">
          DISPATCH AI VOICE CALL TO A SPECIFIC LEAD
        </p>
      </div>

      {/* Main Card */}
      <Card className="border-border/50 bg-card/80 backdrop-blur-sm">
        <CardHeader className="border-b border-border/30">
          <CardTitle className="flex items-center gap-2 font-display text-xs font-semibold tracking-widest text-muted-foreground">
            <PhoneOutgoing className="h-4 w-4" />
            DISPATCH CALL
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleDispatch();
            }}
            className="space-y-6"
          >
            {/* Phone Number — Full Width */}
            <div className="space-y-2">
              <Label className="font-display text-[10px] tracking-widest text-muted-foreground/60">
                PHONE NUMBER (E.164)
              </Label>
              <Input
                type="tel"
                placeholder="+919876543210"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="border-border/50 bg-muted/30 font-mono text-sm tracking-wide"
                required
              />
              {phone.length > 0 && !isPhoneValid && (
                <p className="font-mono text-[11px] text-destructive">
                  Must start with + and include country code (e.g. +919876543210)
                </p>
              )}
            </div>

            {/* 3-Column Grid: Lead, Business, Service */}
            <div className="grid gap-4 md:grid-cols-3">
              <div className="space-y-2">
                <Label className="font-display text-[10px] tracking-widest text-muted-foreground/60">
                  LEAD NAME
                </Label>
                <Input
                  type="text"
                  placeholder="there"
                  value={leadName}
                  onChange={(e) => setLeadName(e.target.value)}
                  className="border-border/50 bg-muted/30 font-mono text-sm tracking-wide"
                />
              </div>
              <div className="space-y-2">
                <Label className="font-display text-[10px] tracking-widest text-muted-foreground/60">
                  BUSINESS NAME
                </Label>
                <Input
                  type="text"
                  placeholder="our company"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  className="border-border/50 bg-muted/30 font-mono text-sm tracking-wide"
                />
              </div>
              <div className="space-y-2">
                <Label className="font-display text-[10px] tracking-widest text-muted-foreground/60">
                  SERVICE TYPE
                </Label>
                <Input
                  type="text"
                  placeholder="our service"
                  value={serviceType}
                  onChange={(e) => setServiceType(e.target.value)}
                  className="border-border/50 bg-muted/30 font-mono text-sm tracking-wide"
                />
              </div>
            </div>

            {/* Agent Profile Selector */}
            <div className="space-y-2">
              <Label className="font-display text-[10px] tracking-widest text-muted-foreground/60">
                AGENT PROFILE
              </Label>
              <Select
                value={agentProfileId}
                onValueChange={(val) =>
                  setAgentProfileId(val === '__default__' ? '' : val)
                }
              >
                <SelectTrigger className="w-full border-border/50 bg-muted/30 font-mono text-xs tracking-wide">
                  <SelectValue
                    placeholder={
                      profilesLoading ? 'LOADING...' : '-- USE DEFAULT --'
                    }
                  />
                </SelectTrigger>
                <SelectContent className="border-border/50 bg-card font-mono text-xs">
                  <SelectItem value="__default__" className="tracking-wide">
                    -- USE DEFAULT --
                  </SelectItem>
                  {profiles.map((p) => (
                    <SelectItem
                      key={p.id}
                      value={p.id}
                      className="tracking-wide"
                    >
                      {p.name}
                      {(p.is_default === 1) && (
                        <span className="ml-2 text-[10px] text-accent">
                          DEFAULT
                        </span>
                      )}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Custom Prompt Toggle */}
            <div className="space-y-3">
              <label className="flex cursor-pointer items-center gap-3">
                <input
                  type="checkbox"
                  checked={useCustomPrompt}
                  onChange={(e) => setUseCustomPrompt(e.target.checked)}
                  className="h-4 w-4 rounded border-border/50 bg-muted/30 accent-primary"
                />
                <span className="font-display text-xs tracking-wide text-muted-foreground">
                  USE CUSTOM SYSTEM PROMPT FOR THIS CALL
                </span>
              </label>

              {useCustomPrompt && (
                <div className="space-y-2">
                  <Label className="font-display text-[10px] tracking-widest text-muted-foreground/60">
                    CUSTOM SYSTEM PROMPT
                  </Label>
                  <textarea
                    placeholder="Override the default system prompt for this call..."
                    value={customPrompt}
                    onChange={(e) => setCustomPrompt(e.target.value)}
                    rows={6}
                    className="w-full rounded-md border border-border/50 bg-muted/30 px-3 py-2 font-mono text-sm text-foreground shadow-xs outline-none transition-[color,box-shadow] placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                  />
                </div>
              )}
            </div>

            {/* Dispatch Button */}
            <div className="flex items-center gap-4 pt-2">
              <Button
                type="submit"
                disabled={dispatching || !isPhoneValid}
                className="gap-2 font-display text-xs tracking-widest"
              >
                {dispatching ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <PhoneOutgoing className="h-4 w-4" />
                )}
                {dispatching ? 'DISPATCHING...' : 'DISPATCH CALL'}
              </Button>

              {!isPhoneValid && phone.length === 0 && (
                <span className="font-mono text-[11px] text-muted-foreground/50">
                  Enter a phone number to dispatch
                </span>
              )}
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Info Card */}
      <Card className="border-border/50 bg-card/80 backdrop-blur-sm">
        <CardContent className="pt-6">
          <div className="space-y-3">
            <h3 className="font-display text-[10px] font-semibold tracking-widest text-muted-foreground/60">
              HOW IT WORKS
            </h3>
            <div className="grid gap-3 md:grid-cols-3">
              {[
                {
                  step: '01',
                  title: 'DISPATCH',
                  desc: 'Enter the lead details and dispatch the AI agent to call them.',
                },
                {
                  step: '02',
                  title: 'AI CONVERSATION',
                  desc: 'The AI agent handles the conversation, books appointments, and logs outcomes.',
                },
                {
                  step: '03',
                  title: 'REVIEW',
                  desc: 'Check Call Logs and CRM for outcomes, recordings, and follow-up notes.',
                },
              ].map((item) => (
                <div
                  key={item.step}
                  className="rounded-lg border border-border/30 bg-muted/10 p-4 transition-colors hover:border-primary/20"
                >
                  <span className="font-mono text-lg font-bold text-primary/40">
                    {item.step}
                  </span>
                  <h4 className="mt-1 font-display text-[10px] font-semibold tracking-widest text-foreground">
                    {item.title}
                  </h4>
                  <p className="mt-1 font-mono text-[11px] leading-relaxed text-muted-foreground/70">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
