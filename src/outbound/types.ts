export interface Lead {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  message: string | null;
  preview_url: string | null;
  status: string;
}

export class OutboundError extends Error {
  code: 'NETWORK' | 'AUTH' | 'VALIDATION';
  constructor(message: string, code: 'NETWORK' | 'AUTH' | 'VALIDATION') {
    super(message);
    this.name = 'OutboundError';
    this.code = code;
  }
}
