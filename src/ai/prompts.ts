import type { ScoringInput } from './types';

const systemPrompt = `You are an outreach specialist for a web design agency.
Your job is to write a concise, personalized cold outreach message for a business that does NOT have a website.

Rules:
- Maximum 80 words
- Sound human and conversational, not salesy
- Mention one specific detail about the business (name, category, or location)
- Explain the specific value a website would bring THEM
- End with a soft call-to-action
- Do NOT use hollow phrases like "in today's digital age" or "take your business to the next level"

Respond with a JSON object only, no markdown or extra text. Schema:
{"message": "<personalized outreach message under 80 words>"}`;

function buildUserPrompt(input: ScoringInput): string {
  const emailStatus = input.hasEmail ? '✅ Email available' : 'No email';
  const phoneStatus = input.hasPhone ? '✅ Phone available' : 'No phone';
  const socialParts: string[] = [];
  if (input.hasInstagram) socialParts.push('Instagram');
  if (input.hasFacebook) socialParts.push('Facebook');
  const socialStatus = socialParts.length > 0
    ? `Has social: ${socialParts.join(', ')}`
    : 'No social media found';
  const categoryDisplay = input.category ? `Category: ${input.category}` : '';

  return `Business: ${input.name}
Type: ${input.businessType ?? 'Unknown'}${categoryDisplay ? `\n${categoryDisplay}` : ''}
Rating: ${input.rating} (${input.reviewsCount} reviews)
Contact: ${emailStatus} | ${phoneStatus}
Social: ${socialStatus}
Address: ${input.address}

Write a personalized outreach message for this business (they have NO website).`;
}

export { systemPrompt, buildUserPrompt };
