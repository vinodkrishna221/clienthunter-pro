import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { runPipeline } from '@/pipeline/index';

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
        if (typeof value === 'string') {
          process.env[key] = value;
        }
      });
    }

    // Run pipeline asynchronously (fire and forget)
    runPipeline(location, businessType).catch((err: unknown) => {
      console.error('[Pipeline] Fatal error:', err);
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
