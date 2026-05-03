import type { ScoringInput } from './types';

const systemPrompt = `You are a lead scoring assistant for a web agency. Your job is to:
1. Score how much a business needs a new website (0-100)
2. Generate a personalized outreach message (<100 words)

Scoring weights:
- No website: 40 points (the single biggest opportunity signal)
- Business type relevance (interior designers, agencies, consultants, salons, restaurants): 20 points
- Established business with reviews (50+ reviews = max points for this category): 15 points
- Has direct email contact available: 10 points (we can reach them without cold-calling)
- Has social media (Instagram/Facebook) but no website: 5 bonus points (digitally active, missing a hub)
- Google listing is unclaimed: 5 bonus points (owner less digitally engaged, more likely to need help)
- High price level ($$$ or $$$$): 5 bonus points (budget available for a website)

Respond with a JSON object only, no markdown or extra text. Schema:
{"score": <integer 0-100>, "message": "<personalized outreach message under 100 words>"}`;

function buildUserPrompt(input: ScoringInput): string {
  const websiteStatus = input.hasWebsite ? 'Has a website' : '❌ No website';
  const emailStatus = input.hasEmail ? '✅ Email available' : 'No email';
  const socialParts: string[] = [];
  if (input.hasInstagram) socialParts.push('Instagram');
  if (input.hasFacebook) socialParts.push('Facebook');
  const socialStatus = socialParts.length > 0
    ? `Has social: ${socialParts.join(', ')}`
    : 'No social media found';
  const claimStatus = input.isUnclaimed
    ? 'Google listing: UNCLAIMED (owner not digitally engaged)'
    : 'Google listing: Claimed';
  const priceDisplay = input.priceLevel ? `Price level: ${input.priceLevel}` : '';
  const categoryDisplay = input.category ? `Category: ${input.category}` : '';

  return `Business: ${input.name}
Type: ${input.businessType ?? 'Unknown'}${categoryDisplay ? `\n${categoryDisplay}` : ''}
Rating: ${input.rating} (${input.reviewsCount} reviews)
Website: ${websiteStatus}
Contact: ${emailStatus}
Social: ${socialStatus}
${claimStatus}${priceDisplay ? `\n${priceDisplay}` : ''}
Address: ${input.address}

Score this lead and write a personalized outreach message.`;
}

export { systemPrompt, buildUserPrompt };
