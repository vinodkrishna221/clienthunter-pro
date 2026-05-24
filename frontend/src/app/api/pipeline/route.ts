import type { NextRequest } from 'next/server';
import { NextResponse, after } from 'next/server';
import { runPipeline } from '@/pipeline/index';

export const maxDuration = 300; // 5 minutes max duration for Vercel Hobby/Pro


export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { location, businessType, variables } = body;

    if (!location || !businessType) {
      return NextResponse.json(
        { error: 'Missing location or businessType' },
        { status: 400 },
      );
    }

    // Inject settings from client into process.env for this execution
    if (variables && typeof variables === 'object') {
      Object.entries(variables).forEach(([key, value]) => {
        if (
          typeof value === 'string' &&
          /^[A-Z_][A-Z0-9_]*$/.test(key) &&
          !['__proto__', 'constructor', 'prototype'].includes(key)
        ) {
          Reflect.set(process.env, key, value);
        }
      });
    }

    // Run pipeline asynchronously after response is sent
    after(() => {
      runPipeline(location, businessType).catch((err: unknown) => {
        console.error('[Pipeline] Fatal error:', err);
      });
    });

    return NextResponse.json({ success: true, message: 'Pipeline initiated' });
  } catch (error) {
    console.error('[Pipeline] API error:', error);
    return NextResponse.json(
      { error: 'Failed to initiate pipeline' },
      { status: 500 },
    );
  }
}
