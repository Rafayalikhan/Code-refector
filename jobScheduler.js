import cron from 'node-cron';
import { fetchAndSaveJobs } from './jobFetcher.js';
import { deleteOldJobs } from './jobCleaner.js';

// Schedule job fetching every 6 hours
cron.schedule('0 */6 * * *', async () => {
  console.log(' Auto-fetching jobs...');
  await fetchAndSaveJobs();
});

// Schedule job cleaning every day at midnight
cron.schedule('0 0 * * *', async () => {
  console.log(' Cleaning old jobs (10+ days)...');
  await deleteOldJobs();
});

console.log(' Job scheduler started successfully');