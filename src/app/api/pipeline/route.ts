import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { runPipeline } from '@/pipeline/index';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { location, businessType } = body;

    if (!location || !businessType) {
      return NextResponse.json(
        { error: 'Missing location or businessType' },
        { status: 400 },
      );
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
