import cron from 'node-cron';
import { fetchAndSaveJobs } from './jobFetcher.js';
import { deleteOldJobs } from './jobCleaner.js';

// Schedule job fetching ONLY on Monday (1), Wednesday (3), and Friday (5)
// Monday = 1, Wednesday = 3, Friday = 5
cron.schedule('0 9 * * 1,3,5', async () => {
  console.log(' Monday/Wednesday/Friday: Auto-fetching jobs...');
  console.log(' Day:', new Date().toLocaleDateString('en-US', { 
    weekday: 'long', 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric' 
  }));
  await fetchAndSaveJobs();
});

// Alternative: Multiple times on these days
cron.schedule('0 9,14,18 * * 1,3,5', async () => {
  console.log(' Monday/Wednesday/Friday (9 AM, 2 PM, 6 PM): Auto-fetching jobs...');
  await fetchAndSaveJobs();
});

// Schedule job cleaning every day at midnight
cron.schedule('0 0 * * *', async () => {
  console.log(' Daily: Cleaning old jobs (10+ days)...');
  await deleteOldJobs();
});

console.log(' Job scheduler started successfully (Runs on Monday, Wednesday & Friday only)');



// import cron from 'node-cron';
// import { fetchAndSaveJobs } from './jobFetcher.js';
// import { deleteOldJobs } from './jobCleaner.js';

// // Schedule job fetching every 6 hours
// cron.schedule('0 */6 * * *', async () => {
//   console.log(' Auto-fetching jobs...');
//   await fetchAndSaveJobs();
// });

// // Schedule job cleaning every day at midnight
// cron.schedule('0 0 * * *', async () => {
//   console.log(' Cleaning old jobs (10+ days)...');
//   await deleteOldJobs();
// });

// console.log(' Job scheduler started successfully');