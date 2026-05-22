import { Command } from 'commander';
import { runScrape } from './index';
import dotenv from 'dotenv';

dotenv.config();

const program = new Command();
program
  .requiredOption('-l, --location <string>', 'Location to search')
  .requiredOption('-t, --type <string>', 'Business type')
  .action(async (options) => {
    try {
      const leads = await runScrape({ location: options.location, type: options.type });
      console.log(JSON.stringify({ inserted: leads.length, skipped: 0 }));
    } catch (err) {
      console.error('Scrape failed:', err);
      process.exit(1);
    }
  });

program.parseAsync(process.argv);
