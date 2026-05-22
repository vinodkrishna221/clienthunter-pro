import type { Lead } from '@/types/lead';
export type { Lead };

export class OutboundError extends Error {
  code: 'NETWORK' | 'AUTH' | 'VALIDATION';
  constructor(message: string, code: 'NETWORK' | 'AUTH' | 'VALIDATION') {
    super(message);
    this.name = 'OutboundError';
    this.code = code;
  }
}
