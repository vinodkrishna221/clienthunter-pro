const systemPrompt = `You are a lead scoring assistant for a web agency. Your job is to:
1. Score how much a business needs a new website (0-100)
2. Generate a personalized outreach message (<100 words)

Scoring weights:
- No website: 40 points
- Business type relevance (interior designers, agencies, consultants need websites most): 25 points
- Established business with reviews: 20 points
- Has phone number: 15 points

Respond with a JSON object only, no markdown or extra text. Schema:
{"score": <integer 0-100>, "message": "<personalized outreach message under 100 words>"}`;

function buildUserPrompt(input: {
  name: string;
  businessType: string | null;
  rating: number;
  reviewsCount: number;
  hasWebsite: boolean;
  address: string;
}): string {
  const websiteStatus = input.hasWebsite ? 'Has a website' : 'No website';
  return `Business: ${input.name}
Type: ${input.businessType ?? 'Unknown'}
Rating: ${input.rating} (${input.reviewsCount} reviews)
Website: ${websiteStatus}
Address: ${input.address}

Score this lead and write a personalized outreach message.`;
}

export { systemPrompt, buildUserPrompt };
