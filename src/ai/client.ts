import type { ScoringInput, ScoringOutput } from './types';
import { AIError } from './types';
import { systemPrompt, buildUserPrompt } from './prompts';
import { getVariable } from '@/settings/settings-manager';

const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1/chat/completions';

function getApiKey(): string {
  const key = getVariable('OPENROUTER_API_KEY');
  if (!key) {
    throw new AIError('Missing OPENROUTER_API_KEY. Please configure it in Settings.', 'AUTH');
  }
  return key;
}

function getModel(): string {
  return getVariable('OPENROUTER_MODEL') ?? 'google/learnlm-2.0-flash-experimental';
}

async function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function parseScoringOutput(raw: unknown): ScoringOutput {
  if (typeof raw !== 'object' || raw === null) {
    throw new AIError('Response is not an object', 'MALFORMED_RESPONSE');
  }

  const obj = raw as Record<string, unknown>;

  const rawScore = obj.score;
  const parsedScore = typeof rawScore === 'string' ? Number(rawScore) : rawScore;

  if (typeof parsedScore !== 'number' || !Number.isInteger(parsedScore) || parsedScore < 0 || parsedScore > 100) {
    throw new AIError(`Invalid score: ${rawScore}`, 'MALFORMED_RESPONSE');
  }

  const finalScore = parsedScore as number;

  if (typeof obj.message !== 'string' || obj.message.trim().length === 0) {
    throw new AIError(`Invalid message: ${obj.message}`, 'MALFORMED_RESPONSE');
  }

  const wordCount = obj.message.trim().split(/\s+/).length;
  if (wordCount > 100) {
    throw new AIError(`Message exceeds 100 words: ${wordCount} words`, 'MALFORMED_RESPONSE');
  }

  return { score: finalScore, message: obj.message.trim() };
}

interface OpenRouterMessage {
  content: string;
}

interface OpenRouterChoice {
  message: OpenRouterMessage;
}

interface OpenRouterResponse {
  choices?: OpenRouterChoice[];
}

export async function callOpenRouter(input: ScoringInput, retries = 2): Promise<ScoringOutput> {
  const apiKey = getApiKey();
  const model = getModel();
  const userPrompt = buildUserPrompt(input);

  const body = JSON.stringify({
    model,
    messages: [
      { role: 'system' as const, content: systemPrompt },
      { role: 'user' as const, content: userPrompt },
    ],
    response_format: { type: 'json_object' },
    max_tokens: 300,
  });

  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const response = await fetch(OPENROUTER_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
          'HTTP-Referer': 'https://clienthunter-pro.local',
          'X-Title': 'ClientHunter Pro',
        },
        body,
      });

      if (!response.ok) {
        const text = await response.text();
        if (response.status === 401 || response.status === 403) {
          throw new AIError(`Auth error ${response.status}: ${text}`, 'AUTH');
        }
        throw new AIError(`API error ${response.status}: ${text}`, 'NETWORK');
      }

      const data = await response.json() as OpenRouterResponse;
      const content = data?.choices?.[0]?.message?.content;

      if (typeof content !== 'string') {
        throw new AIError('Missing or invalid content in response', 'MALFORMED_RESPONSE');
      }

      const parsed = JSON.parse(content) as unknown;
      return parseScoringOutput(parsed);
    } catch (err) {
      if (err instanceof AIError && err.code !== 'NETWORK') {
        throw err;
      }
      lastError = err instanceof AIError ? err : new AIError(`Network error: ${(err as Error).message}`, 'NETWORK');
      if (attempt < retries) {
        const isRateLimit = lastError?.message?.includes('429');
        const waitTime = isRateLimit ? 5000 * (attempt + 1) : 1000 * (attempt + 1);
        await delay(waitTime);
      }
    }
  }

  throw lastError ?? new AIError('Unknown error after retries', 'NETWORK');
}
