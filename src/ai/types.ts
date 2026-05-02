export interface Lead {
  id: string;
  name: string;
  address: string;
  phone: string;
  website: string | null;
  rating: number;
  maps_url: string | null;
  business_type: string | null;
  reviews_count: number;
  permanently_closed: boolean;
  status: string;
}

export interface ScoringInput {
  name: string;
  businessType: string | null;
  rating: number;
  reviewsCount: number;
  hasWebsite: boolean;
  address: string;
}

export interface ScoringOutput {
  score: number;
  message: string;
}

export class AIError extends Error {
  code: 'NETWORK' | 'AUTH' | 'VALIDATION' | 'MALFORMED_RESPONSE';
  constructor(message: string, code: 'NETWORK' | 'AUTH' | 'VALIDATION' | 'MALFORMED_RESPONSE') {
    super(message);
    this.name = 'AIError';
    this.code = code;
  }
}
