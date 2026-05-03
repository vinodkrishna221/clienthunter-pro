import path from 'path';
import { fileURLToPath } from 'url';

// On Vercel, the 'public' folder is always included in the deployment.
// Using process.cwd() ensures we find it in the production environment.
const TEMPLATES_DIR = path.join(process.cwd(), 'public', 'templates');

interface TemplateMapping {
  [key: string]: string;
}

const templateMap: TemplateMapping = {
  // Home Decor
  'home_decor': 'home_decor_template.html',
  'home decor': 'home_decor_template.html',
  'home decor store': 'home_decor_template.html',
  'home furnishings': 'home_decor_template.html',
  'interior decor': 'home_decor_template.html',
  'interior decorations': 'home_decor_template.html',

  // Interior Designer
  'interior_designer': 'interior_designer_template.html',
  'interior designer': 'interior_designer_template.html',
  'interior design': 'interior_designer_template.html',
  'interior design studio': 'interior_designer_template.html',
  'interior decorator': 'interior_designer_template.html',
  'interior styling': 'interior_designer_template.html',

  // Real Estate
  'real_estate': 'real_estate_template.html',
  'real estate': 'real_estate_template.html',
  'real estate agent': 'real_estate_template.html',
  'realtor': 'real_estate_template.html',
  'realty': 'real_estate_template.html',
  'property dealer': 'real_estate_template.html',
  'property agent': 'real_estate_template.html',
  'housing consultant': 'real_estate_template.html',

  // Additional common types (fallback to default, customize later)
  'restaurant': 'default_template.html',
  'restaurant owner': 'default_template.html',
  'cafe': 'default_template.html',
  'food': 'default_template.html',
  'gym': 'default_template.html',
  'fitness': 'default_template.html',
  'spa': 'default_template.html',
  'salon': 'default_template.html',
  'beauty': 'default_template.html',
  'dentist': 'default_template.html',
  'doctor': 'default_template.html',
  'clinic': 'default_template.html',
  'lawyer': 'default_template.html',
  'attorney': 'default_template.html',
  'plumber': 'default_template.html',
  'electrician': 'default_template.html',
  'contractor': 'default_template.html',
  'automotive': 'default_template.html',
  'mechanic': 'default_template.html',
  'retail': 'default_template.html',
  'boutique': 'default_template.html',
  'clothing': 'default_template.html',
  'fashion': 'default_template.html',
  'photographer': 'default_template.html',
  'wedding': 'default_template.html',
  'event': 'default_template.html',
  'catering': 'default_template.html',
};

const BUSINESS_TYPE_ALIASES: Record<string, string> = {};
for (const [key, value] of Object.entries(templateMap)) {
  BUSINESS_TYPE_ALIASES[key] = value;
}

export function getTemplateForBusinessType(businessType: string | null): string {
  if (!businessType) {
    return path.join(TEMPLATES_DIR, 'default_template.html');
  }

  const normalized = businessType.toLowerCase().trim();

  // Direct match
  if (templateMap[normalized]) {
    return path.join(TEMPLATES_DIR, templateMap[normalized]);
  }

  // Try replacing spaces with underscores
  const withUnderscores = normalized.replace(/\\s+/g, '_');
  const t1 = templateMap[withUnderscores];
  if (t1) {
    return path.join(TEMPLATES_DIR, t1);
  }

  // Try replacing underscores with spaces
  const withSpaces = normalized.replace(/_/g, ' ');
  const t2 = templateMap[withSpaces];
  if (t2) {
    return path.join(TEMPLATES_DIR, t2);
  }

  // Fuzzy: check if any key contains the normalized string
  for (const key of Object.keys(templateMap)) {
    if (key.includes(normalized) || normalized.includes(key)) {
      const t3 = templateMap[key];
      if (t3) return path.join(TEMPLATES_DIR, t3);
    }
  }

  // Fallback to default
  return path.join(TEMPLATES_DIR, 'default_template.html');
}

export { BUSINESS_TYPE_ALIASES };
