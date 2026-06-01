'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  LayoutTemplate,
  Plus,
  Trash2,
  Pencil,
  Star,
  ChevronDown,
  ChevronRight,
  Copy,
  Check,
  Upload,
  FileCode,
  Eye,
  X,
  Loader2,
  Info,
} from 'lucide-react';
import { createClientSupabaseClient } from '@/lib/supabase/client';
import { toast } from 'sonner';

// ── Types ─────────────────────────────────────────────────────

interface Template {
  id: string;
  name: string;
  business_types: string[];
  html_content: string;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

// ── Sample data for preview fill ──────────────────────────────

const SAMPLE_DATA: Record<string, string> = {
  '{{BUSINESS_NAME}}': 'Sample Business',
  '{{BUSINESS_TYPE}}': 'Restaurant',
  '{{CITY}}': 'Hyderabad',
  '{{PHONE}}': '+91 9876543210',
  '{{RATING}}': '4.5★',
  '{{REVIEWS_COUNT}}': '127',
  '{{SOCIAL_PROOF}}': '4.5★ · 127 reviews',
};

function fillSampleData(html: string): string {
  let result = html;
  for (const [placeholder, value] of Object.entries(SAMPLE_DATA)) {
    result = result.replaceAll(placeholder, value);
  }
  return result;
}

// ── Copyable AI Prompt ────────────────────────────────────────

const AI_PROMPT = `Create a professional, responsive HTML website template for a business outreach campaign. The template should be a single self-contained HTML file.

REQUIREMENTS:
- Modern, clean design with professional aesthetics
- Fully responsive (mobile + desktop)
- Use Tailwind CSS via CDN (<script src="https://cdn.tailwindcss.com"></script>) or inline styles
- Include Google Fonts for typography
- The template must use these exact placeholders (double curly braces):

PLACEHOLDERS (use these exactly as shown):
  {{BUSINESS_NAME}}  → The business's name (e.g., "Sunrise Interiors")
  {{BUSINESS_TYPE}}  → Type of business (e.g., "Interior Designer")
  {{CITY}}           → City derived from their address (e.g., "Hyderabad")
  {{PHONE}}          → Business phone number (e.g., "+91 9876543210")
  {{RATING}}         → Star rating display (e.g., "4.5★")
  {{REVIEWS_COUNT}}  → Number of reviews (e.g., "127")
  {{SOCIAL_PROOF}}   → Combined string (e.g., "4.5★ · 127 reviews")

STRUCTURE TO INCLUDE:
1. Hero section with business name and call-to-action
2. Services/features section
3. Social proof section using {{RATING}} and {{REVIEWS_COUNT}}
4. Contact section with phone link using {{PHONE}}
5. Footer with "Powered by ClientHunter Pro"

The template should convince the business owner that having a website like this would benefit them. Make it look premium and professional.`;

// ── Placeholder info table data ───────────────────────────────

const PLACEHOLDERS = [
  { placeholder: '{{BUSINESS_NAME}}', description: 'The business name from Google Maps', example: 'Sunrise Interiors' },
  { placeholder: '{{BUSINESS_TYPE}}', description: 'Type of business (from pipeline input)', example: 'Interior Designer' },
  { placeholder: '{{CITY}}', description: 'City extracted from the address', example: 'Hyderabad' },
  { placeholder: '{{PHONE}}', description: 'Business phone number', example: '+91 9876543210' },
  { placeholder: '{{RATING}}', description: 'Star rating with ★ symbol (empty if no rating)', example: '4.5★' },
  { placeholder: '{{REVIEWS_COUNT}}', description: 'Number of Google reviews', example: '127' },
  { placeholder: '{{SOCIAL_PROOF}}', description: 'Rating + reviews combined', example: '4.5★ · 127 reviews' },
];

// ── Main Page ─────────────────────────────────────────────────

export default function TemplatesPage() {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [guideOpen, setGuideOpen] = useState(true);
  const [promptCopied, setPromptCopied] = useState(false);

  // ── Editor modal state ────────────────────────────────────
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<Template | null>(null);
  const [editorName, setEditorName] = useState('');
  const [editorTypes, setEditorTypes] = useState('');
  const [editorHtml, setEditorHtml] = useState('');
  const [editorDefault, setEditorDefault] = useState(false);
  const [editorSaving, setEditorSaving] = useState(false);

  // ── Full preview modal ────────────────────────────────────
  const [previewTemplate, setPreviewTemplate] = useState<Template | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // ── Load templates ────────────────────────────────────────

  const loadTemplates = useCallback(async () => {
    try {
      const supabase = createClientSupabaseClient();
      const { data, error } = await supabase
        .from('templates')
        .select('*')
        .order('is_default', { ascending: false })
        .order('created_at', { ascending: true });

      if (error) throw error;
      setTemplates(data || []);
    } catch (err) {
      toast.error(`Failed to load templates: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTemplates();
  }, [loadTemplates]);

  // ── Copy AI prompt ────────────────────────────────────────

  const copyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(AI_PROMPT);
      setPromptCopied(true);
      toast.success('AI prompt copied to clipboard');
      setTimeout(() => setPromptCopied(false), 2000);
    } catch {
      toast.error('Failed to copy — try selecting the text manually');
    }
  };

  // ── Open editor for new / edit ────────────────────────────

  const openEditor = (template?: Template) => {
    if (template) {
      setEditingTemplate(template);
      setEditorName(template.name);
      setEditorTypes(template.business_types.join(', '));
      setEditorHtml(template.html_content);
      setEditorDefault(template.is_default);
    } else {
      setEditingTemplate(null);
      setEditorName('');
      setEditorTypes('');
      setEditorHtml('');
      setEditorDefault(false);
    }
    setEditorOpen(true);
  };

  const closeEditor = () => {
    setEditorOpen(false);
    setEditingTemplate(null);
  };

  // ── File upload handler ───────────────────────────────────

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.endsWith('.html') && !file.name.endsWith('.htm')) {
      toast.error('Please upload an HTML file (.html or .htm)');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      setEditorHtml(content);
      toast.success(`Loaded ${file.name} (${(file.size / 1024).toFixed(1)} KB)`);
    };
    reader.onerror = () => {
      toast.error('Failed to read the file');
    };
    reader.readAsText(file);

    // Reset input so the same file can be re-uploaded
    e.target.value = '';
  };

  // ── Save template ─────────────────────────────────────────

  const saveTemplate = async () => {
    if (!editorName.trim()) {
      toast.error('Template name is required');
      return;
    }
    if (!editorHtml.trim()) {
      toast.error('HTML content is required');
      return;
    }

    setEditorSaving(true);

    try {
      const supabase = createClientSupabaseClient();
      const businessTypes = editorTypes
        .split(',')
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean);

      const payload = {
        name: editorName.trim(),
        business_types: businessTypes,
        html_content: editorHtml,
        is_default: editorDefault,
        updated_at: new Date().toISOString(),
      };

      // If setting as default, unset all others first
      if (editorDefault) {
        await supabase
          .from('templates')
          .update({ is_default: false })
          .neq('id', editingTemplate?.id ?? '');
      }

      if (editingTemplate) {
        const { error } = await supabase
          .from('templates')
          .update(payload)
          .eq('id', editingTemplate.id);
        if (error) throw error;
        toast.success(`Template "${editorName.trim()}" updated`);
      } else {
        const { error } = await supabase
          .from('templates')
          .insert(payload);
        if (error) throw error;
        toast.success(`Template "${editorName.trim()}" created`);
      }

      closeEditor();
      await loadTemplates();
    } catch (err) {
      toast.error(`Save failed: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
      setEditorSaving(false);
    }
  };

  // ── Delete template ───────────────────────────────────────

  const deleteTemplate = async (template: Template) => {
    if (template.is_default) {
      toast.error('Cannot delete the default template. Set another template as default first.');
      return;
    }

    if (!confirm(`Delete template "${template.name}"? This cannot be undone.`)) return;

    try {
      const supabase = createClientSupabaseClient();
      const { error } = await supabase
        .from('templates')
        .delete()
        .eq('id', template.id);
      if (error) throw error;
      toast.success(`Template "${template.name}" deleted`);
      await loadTemplates();
    } catch (err) {
      toast.error(`Delete failed: ${err instanceof Error ? err.message : 'Unknown error'}`);
    }
  };

  // ── Set as default ────────────────────────────────────────

  const setAsDefault = async (template: Template) => {
    try {
      const supabase = createClientSupabaseClient();

      // Unset all defaults
      await supabase
        .from('templates')
        .update({ is_default: false })
        .neq('id', template.id);

      // Set this one as default
      const { error } = await supabase
        .from('templates')
        .update({ is_default: true })
        .eq('id', template.id);

      if (error) throw error;
      toast.success(`"${template.name}" is now the default template`);
      await loadTemplates();
    } catch (err) {
      toast.error(`Failed to set default: ${err instanceof Error ? err.message : 'Unknown error'}`);
    }
  };

  // ── Render ────────────────────────────────────────────────

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-wider text-foreground">
            WEBSITE TEMPLATES
          </h1>
          <p className="mt-1 font-mono text-xs tracking-wide text-muted-foreground">
            MANAGE PREVIEW TEMPLATES · CREATE NEW · PREVIEW EXISTING
          </p>
        </div>
        <Button
          onClick={() => openEditor()}
          className="font-display text-xs tracking-widest"
          size="lg"
        >
          <Plus className="mr-2 h-4 w-4" />
          ADD TEMPLATE
        </Button>
      </div>

      {/* ── Instruction Guide (collapsible) ─────────────────── */}
      <Card className="border-border/50 bg-card/80 backdrop-blur-sm">
        <CardHeader
          className="cursor-pointer border-b border-border/30 transition-colors hover:bg-muted/20"
          onClick={() => setGuideOpen(!guideOpen)}
        >
          <CardTitle className="flex items-center gap-2 font-display text-sm font-semibold tracking-widest text-muted-foreground">
            <Info className="h-4 w-4 text-primary" />
            TEMPLATE CREATION GUIDE
            {guideOpen ? (
              <ChevronDown className="ml-auto h-4 w-4" />
            ) : (
              <ChevronRight className="ml-auto h-4 w-4" />
            )}
          </CardTitle>
        </CardHeader>

        {guideOpen && (
          <CardContent className="space-y-5 pt-5">
            {/* Placeholder table */}
            <div>
              <h3 className="mb-2 font-display text-xs font-semibold tracking-widest text-foreground">
                AVAILABLE PLACEHOLDERS
              </h3>
              <div className="overflow-x-auto rounded-sm border border-border/30">
                <table className="w-full text-left font-mono text-xs">
                  <thead>
                    <tr className="border-b border-border/30 bg-muted/30">
                      <th className="px-3 py-2 font-display text-[10px] tracking-widest text-muted-foreground">
                        PLACEHOLDER
                      </th>
                      <th className="px-3 py-2 font-display text-[10px] tracking-widest text-muted-foreground">
                        DESCRIPTION
                      </th>
                      <th className="px-3 py-2 font-display text-[10px] tracking-widest text-muted-foreground">
                        EXAMPLE
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {PLACEHOLDERS.map((p) => (
                      <tr
                        key={p.placeholder}
                        className="border-b border-border/20 last:border-0"
                      >
                        <td className="px-3 py-2">
                          <code className="rounded-sm bg-primary/10 px-1.5 py-0.5 text-primary">
                            {p.placeholder}
                          </code>
                        </td>
                        <td className="px-3 py-2 text-muted-foreground">
                          {p.description}
                        </td>
                        <td className="px-3 py-2 text-foreground/80">
                          {p.example}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Guidelines */}
            <div>
              <h3 className="mb-2 font-display text-xs font-semibold tracking-widest text-foreground">
                GUIDELINES
              </h3>
              <ul className="space-y-1 font-mono text-xs text-muted-foreground">
                <li className="flex items-start gap-2">
                  <span className="mt-0.5 text-accent">▸</span>
                  Templates must be valid, self-contained HTML files
                </li>
                <li className="flex items-start gap-2">
                  <span className="mt-0.5 text-accent">▸</span>
                  Include at least <code className="text-primary">{'{{BUSINESS_NAME}}'}</code> placeholder
                </li>
                <li className="flex items-start gap-2">
                  <span className="mt-0.5 text-accent">▸</span>
                  Use Tailwind CSS CDN or inline styles (no external CSS files)
                </li>
                <li className="flex items-start gap-2">
                  <span className="mt-0.5 text-accent">▸</span>
                  Keep the design responsive for mobile and desktop
                </li>
                <li className="flex items-start gap-2">
                  <span className="mt-0.5 text-accent">▸</span>
                  One template can serve multiple business types (comma-separated)
                </li>
              </ul>
            </div>

            {/* Copyable AI Prompt */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <h3 className="font-display text-xs font-semibold tracking-widest text-foreground">
                  AI GENERATION PROMPT
                </h3>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={copyPrompt}
                  className="h-7 gap-1.5 font-display text-[10px] tracking-widest"
                >
                  {promptCopied ? (
                    <>
                      <Check className="h-3 w-3 text-accent" />
                      COPIED
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      COPY PROMPT
                    </>
                  )}
                </Button>
              </div>
              <p className="mb-2 font-mono text-[10px] text-muted-foreground/70">
                Copy this prompt and paste it into ChatGPT, Claude, or any AI to generate a website template:
              </p>
              <div className="max-h-40 overflow-y-auto rounded-sm border border-border/30 bg-muted/20 p-3">
                <pre className="whitespace-pre-wrap font-mono text-[11px] leading-relaxed text-foreground/70">
                  {AI_PROMPT}
                </pre>
              </div>
            </div>
          </CardContent>
        )}
      </Card>

      {/* ── Template Gallery ────────────────────────────────── */}
      <div>
        <h2 className="mb-4 font-display text-sm font-semibold tracking-widest text-muted-foreground">
          TEMPLATE GALLERY ({templates.length})
        </h2>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
            <span className="ml-2 font-mono text-xs text-muted-foreground">
              Loading templates...
            </span>
          </div>
        ) : templates.length === 0 ? (
          <Card className="border-border/50 bg-card/80 backdrop-blur-sm">
            <CardContent className="flex flex-col items-center justify-center py-16">
              <LayoutTemplate className="mb-3 h-10 w-10 text-muted-foreground/30" />
              <p className="font-display text-sm tracking-widest text-muted-foreground">
                NO TEMPLATES FOUND
              </p>
              <p className="mt-1 font-mono text-xs text-muted-foreground/60">
                Add your first template using the button above
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {templates.map((template) => (
              <Card
                key={template.id}
                className="group relative border-border/50 bg-card/80 backdrop-blur-sm transition-all duration-200 hover:border-primary/30 hover:shadow-[0_0_20px_hsl(36_100%_50%/0.08)]"
              >
                {/* Default badge */}
                {template.is_default && (
                  <div className="absolute right-3 top-3 z-10 flex items-center gap-1 rounded-sm bg-primary/20 px-2 py-0.5">
                    <Star className="h-3 w-3 fill-primary text-primary" />
                    <span className="font-display text-[9px] tracking-widest text-primary">
                      DEFAULT
                    </span>
                  </div>
                )}

                {/* Iframe preview */}
                <div
                  className="relative cursor-pointer overflow-hidden rounded-t-lg border-b border-border/30"
                  onClick={() => setPreviewTemplate(template)}
                >
                  <div className="h-[220px] w-full bg-white">
                    <iframe
                      srcDoc={fillSampleData(template.html_content)}
                      sandbox="allow-same-origin"
                      className="h-[660px] w-[300%] origin-top-left scale-[0.333] pointer-events-none"
                      title={`Preview of ${template.name}`}
                    />
                  </div>
                  <div className="absolute inset-0 flex items-center justify-center bg-black/0 opacity-0 transition-all duration-200 group-hover:bg-black/40 group-hover:opacity-100">
                    <div className="flex items-center gap-2 rounded-sm bg-card/90 px-3 py-1.5 backdrop-blur-sm">
                      <Eye className="h-3 w-3 text-primary" />
                      <span className="font-display text-[10px] tracking-widest text-foreground">
                        PREVIEW
                      </span>
                    </div>
                  </div>
                </div>

                <CardContent className="space-y-3 pt-4">
                  {/* Template name */}
                  <h3 className="font-display text-xs font-bold tracking-wider text-foreground">
                    {template.name}
                  </h3>

                  {/* Business types */}
                  <div className="flex flex-wrap gap-1.5">
                    {template.business_types.length > 0 ? (
                      template.business_types.slice(0, 5).map((type) => (
                        <span
                          key={type}
                          className="rounded-sm border border-border/40 bg-muted/30 px-2 py-0.5 font-mono text-[10px] text-muted-foreground"
                        >
                          {type}
                        </span>
                      ))
                    ) : (
                      <span className="font-mono text-[10px] text-muted-foreground/50">
                        No business types assigned
                      </span>
                    )}
                    {template.business_types.length > 5 && (
                      <span className="rounded-sm bg-muted/30 px-2 py-0.5 font-mono text-[10px] text-muted-foreground">
                        +{template.business_types.length - 5} more
                      </span>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 pt-1">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openEditor(template)}
                      className="h-7 gap-1 font-display text-[10px] tracking-widest"
                    >
                      <Pencil className="h-3 w-3" />
                      EDIT
                    </Button>
                    {!template.is_default && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setAsDefault(template)}
                        className="h-7 gap-1 font-display text-[10px] tracking-widest"
                      >
                        <Star className="h-3 w-3" />
                        SET DEFAULT
                      </Button>
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => deleteTemplate(template)}
                      className="ml-auto h-7 gap-1 font-display text-[10px] tracking-widest text-destructive hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2 className="h-3 w-3" />
                      DELETE
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* ── Full Preview Modal ──────────────────────────────── */}
      {previewTemplate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
          <div className="relative mx-4 h-[90vh] w-full max-w-5xl overflow-hidden rounded-lg border border-border/50 bg-card shadow-2xl">
            {/* Modal header */}
            <div className="flex items-center justify-between border-b border-border/30 px-5 py-3">
              <div className="flex items-center gap-3">
                <Eye className="h-4 w-4 text-primary" />
                <span className="font-display text-xs font-bold tracking-widest text-foreground">
                  {previewTemplate.name}
                </span>
                {previewTemplate.is_default && (
                  <span className="flex items-center gap-1 rounded-sm bg-primary/20 px-2 py-0.5">
                    <Star className="h-3 w-3 fill-primary text-primary" />
                    <span className="font-display text-[9px] tracking-widest text-primary">
                      DEFAULT
                    </span>
                  </span>
                )}
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setPreviewTemplate(null)}
                className="h-7 w-7 p-0"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            {/* Iframe */}
            <iframe
              srcDoc={fillSampleData(previewTemplate.html_content)}
              sandbox="allow-same-origin allow-scripts"
              className="h-[calc(100%-49px)] w-full bg-white"
              title={`Full preview of ${previewTemplate.name}`}
            />
          </div>
        </div>
      )}

      {/* ── Add/Edit Template Modal ─────────────────────────── */}
      {editorOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
          <div className="relative mx-4 flex h-[92vh] w-full max-w-7xl overflow-hidden rounded-lg border border-border/50 bg-card shadow-2xl">
            {/* Left panel — form */}
            <div className="flex w-1/2 flex-col border-r border-border/30">
              {/* Header */}
              <div className="flex items-center justify-between border-b border-border/30 px-5 py-3">
                <div className="flex items-center gap-2">
                  <FileCode className="h-4 w-4 text-primary" />
                  <span className="font-display text-xs font-bold tracking-widest text-foreground">
                    {editingTemplate ? 'EDIT TEMPLATE' : 'NEW TEMPLATE'}
                  </span>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={closeEditor}
                  className="h-7 w-7 p-0"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>

              {/* Form fields */}
              <div className="flex-1 overflow-y-auto p-5 space-y-4">
                {/* Template name */}
                <div className="space-y-1.5">
                  <Label className="font-display text-[10px] tracking-widest text-muted-foreground">
                    TEMPLATE NAME *
                  </Label>
                  <Input
                    value={editorName}
                    onChange={(e) => setEditorName(e.target.value)}
                    placeholder="e.g. Restaurant Premium Template"
                    className="border-border/50 bg-muted/30 font-mono text-sm placeholder:text-muted-foreground/40"
                  />
                </div>

                {/* Business types */}
                <div className="space-y-1.5">
                  <Label className="font-display text-[10px] tracking-widest text-muted-foreground">
                    BUSINESS TYPES (comma-separated)
                  </Label>
                  <Input
                    value={editorTypes}
                    onChange={(e) => setEditorTypes(e.target.value)}
                    placeholder="e.g. restaurant, cafe, food truck, bakery"
                    className="border-border/50 bg-muted/30 font-mono text-sm placeholder:text-muted-foreground/40"
                  />
                  <p className="font-mono text-[10px] text-muted-foreground/60">
                    Pipeline will match leads to this template by business type
                  </p>
                </div>

                {/* Default toggle */}
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editorDefault}
                    onChange={(e) => setEditorDefault(e.target.checked)}
                    className="h-4 w-4 rounded border-border/50 bg-muted/30 text-primary accent-primary"
                  />
                  <span className="font-display text-[10px] tracking-widest text-muted-foreground">
                    SET AS DEFAULT TEMPLATE
                  </span>
                </label>

                {/* File upload */}
                <div className="space-y-1.5">
                  <Label className="font-display text-[10px] tracking-widest text-muted-foreground">
                    UPLOAD HTML FILE
                  </Label>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".html,.htm"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex w-full items-center justify-center gap-2 rounded-md border border-dashed border-border/50 bg-muted/10 px-4 py-6 transition-colors hover:border-primary/40 hover:bg-primary/5"
                  >
                    <Upload className="h-5 w-5 text-muted-foreground/60" />
                    <span className="font-mono text-xs text-muted-foreground/60">
                      Click to upload .html file
                    </span>
                  </button>
                </div>

                {/* Code editor textarea */}
                <div className="space-y-1.5">
                  <Label className="font-display text-[10px] tracking-widest text-muted-foreground">
                    HTML CONTENT *
                  </Label>
                  <textarea
                    value={editorHtml}
                    onChange={(e) => setEditorHtml(e.target.value)}
                    placeholder="Paste your HTML template here..."
                    className="h-80 w-full resize-none rounded-md border border-border/50 bg-muted/20 p-3 font-mono text-xs leading-relaxed text-foreground/90 placeholder:text-muted-foreground/30 focus:border-primary/50 focus:outline-none focus:ring-1 focus:ring-primary/30"
                    spellCheck={false}
                  />
                </div>
              </div>

              {/* Footer buttons */}
              <div className="flex items-center justify-end gap-2 border-t border-border/30 px-5 py-3">
                <Button
                  variant="outline"
                  onClick={closeEditor}
                  className="font-display text-[10px] tracking-widest"
                >
                  CANCEL
                </Button>
                <Button
                  onClick={saveTemplate}
                  disabled={editorSaving}
                  className="font-display text-[10px] tracking-widest"
                >
                  {editorSaving ? (
                    <>
                      <Loader2 className="mr-2 h-3 w-3 animate-spin" />
                      SAVING...
                    </>
                  ) : editingTemplate ? (
                    'UPDATE TEMPLATE'
                  ) : (
                    'CREATE TEMPLATE'
                  )}
                </Button>
              </div>
            </div>

            {/* Right panel — live preview */}
            <div className="flex w-1/2 flex-col">
              <div className="flex items-center gap-2 border-b border-border/30 px-5 py-3">
                <Eye className="h-4 w-4 text-accent" />
                <span className="font-display text-xs font-bold tracking-widest text-muted-foreground">
                  LIVE PREVIEW
                </span>
              </div>
              <div className="flex-1 bg-white">
                {editorHtml.trim() ? (
                  <iframe
                    srcDoc={fillSampleData(editorHtml)}
                    sandbox="allow-same-origin allow-scripts"
                    className="h-full w-full"
                    title="Template live preview"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center">
                    <div className="text-center">
                      <LayoutTemplate className="mx-auto mb-2 h-8 w-8 text-gray-300" />
                      <p className="font-mono text-xs text-gray-400">
                        Paste HTML or upload a file to see the preview
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
