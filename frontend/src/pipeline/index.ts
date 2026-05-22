import { program } from 'commander';
import { runAI } from '@/ai/index';
import { runPreview } from '@/preview/index';
import { runOutbound } from '@/outbound/index';
import { runScrape } from '@/scraper/index';

async function runScraper(location: string, businessType: string): Promise<number> {
  try {
    const leads = await runScrape({ location, type: businessType });
    return leads.length;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new Error(`Scraper invocation failed: ${msg}`);
  }
}

export interface PipelineResult {
  scraped: number;
  scored: number;
  ready: number;
  sent: number;
  failed: number;
}

export async function runPipeline(location: string, businessType: string): Promise<PipelineResult> {
  const result: PipelineResult = {
    scraped: 0,
    scored: 0,
    ready: 0,
    sent: 0,
    failed: 0,
  };

  console.log('\n\u{1F680} ClientHunter Pro — Pipeline');
  console.log(`   Location:    ${location}`);
  console.log(`   Business:    ${businessType}\n`);

  // Stage1: Scraper
  console.log('\u{1F4CD} Stage 1 — Scraper');
  try {
    result.scraped = await runScraper(location, businessType);
    console.log(`   ✓  Scraped ${result.scraped} leads\n`);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`   ✗  Scraper failed: ${msg}`);
    console.error('   Pipeline aborted.\n');
    return result;
  }

  // Stage2: AI Agent
  console.log('\u{1F916} Stage 2 — AI Agent');
  try {
    await runAI();
    result.scored = result.scraped;
    console.log('   ✓  AI processing complete\n');
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`   ✗  AI Agent failed: ${msg}`);
    console.error('   Pipeline aborted.\n');
    return result;
  }

  // Stage3: Preview Agent
  console.log('\u{1F3A8} Stage 3 — Preview Agent');
  try {
    const previewResult = await runPreview();
    result.ready = previewResult.ready;
    result.failed = previewResult.failed;
    console.log(`   ✓  Preview done: ${result.ready} ready, ${result.failed} failed\n`);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`   ✗  Preview Agent failed: ${msg}`);
    console.error('   Continuing without previews...\n');
  }

  // Stage4: Outbound Agent
  console.log('\u{1F4E7} Stage 4 — Outbound Agent');
  try {
    const outboundResult = await runOutbound();
    result.sent = outboundResult.sent;
    result.failed += outboundResult.failed;
    console.log(`   ✓  Outbound done: ${result.sent} sent, ${outboundResult.failed} failed\n`);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`   ✗  Outbound Agent failed: ${msg}\n`);
  }

  console.log('✅ Pipeline complete.\n');
  return result;
}

// CLI
if (require.main === module) {
  program
    .requiredOption('-l, --location <location>', 'Location to scrape (e.g. "Hyderabad")')
    .requiredOption('-t, --type <type>', 'Business type (e.g. "interior designer")')
    .parse(process.argv);

  const opts = program.opts<{ location: string; type: string }>();
  runPipeline(opts.location, opts.type).catch((err) => {
    console.error('Pipeline fatal error:', err);
    process.exit(1);
  });
}
