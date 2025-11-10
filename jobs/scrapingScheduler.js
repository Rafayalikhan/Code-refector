// jobs/scrapingScheduler.js
import cron from 'node-cron';
import { aecScrapingService } from '../services/aecScrapingService.js';

class ScrapingScheduler {
  constructor() {
    this.isRunning = false;
  }

  async runScheduledScraping() {
    if (this.isRunning) {
      console.log(' Scraping job already running, skipping...');
      return;
    }

    this.isRunning = true;
    const startTime = new Date();
    
    console.log(`\n🕒 Starting scheduled AEC scraping at ${startTime.toISOString()}`);

    try {
      const results = await aecScrapingService.scrapeAllWebsites();
      
      console.log(` Scheduled scraping completed at ${new Date().toISOString()}`);
      console.log(` Results:`, results);
      
    } catch (error) {
      console.error(' Scheduled scraping failed:', error);
    } finally {
      this.isRunning = false;
    }
  }

  start() {
    // Run every 24 hours at 2 AM
    cron.schedule('0 2 * * *', () => {
      this.runScheduledScraping();
    });

    // Also run immediately on startup (optional)
    setTimeout(() => {
      this.runScheduledScraping();
    }, 10000); // 10 seconds after startup

    console.log(' AEC scraping scheduler started (runs every 24 hours at 2 AM)');
  }
}

export const scrapingScheduler = new ScrapingScheduler();