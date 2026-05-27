// services/aecScrapingService.js
import axios from 'axios';
import * as cheerio from 'cheerio';
import puppeteer from 'puppeteer';
import { Project } from '../Models/Project.js';
import { ScrapingLog } from '../Models/ScrapingLog.js';

class AECScrapingService {
  constructor() {
    this.axiosInstance = axios.create({
      timeout: 30000,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.5',
        'Accept-Encoding': 'gzip, deflate, br',
        'Connection': 'keep-alive',
      }
    });

    this.websites = [
      {
        name: 'gensler',
        url: 'https://www.gensler.com/projects/all',
        enabled: true
      },
      {
        name: 'foster',
        url: 'https://www.fosterandpartners.com/projects',
        enabled: true
      }
    ];
  }

  // Delay function for rate limiting
  async delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // Make request with retry logic
  async makeRequest(url, retries = 3) {
    for (let attempt = 1; attempt <= retries; attempt++) {
      try {
        console.log(`🔍 Attempt ${attempt} for ${url}`);
        const response = await this.axiosInstance.get(url);
        return response;
      } catch (error) {
        if (attempt === retries) {
          throw error;
        }
        console.log(`⚠️ Attempt ${attempt} failed, retrying in 2s...`);
        await this.delay(2000);
      }
    }
  }

  // IMPROVED Gensler Scraper with Puppeteer - Fixed with exact selectors
  async scrapeGensler() {
    let browser;
    try {
      console.log('🏗️ Starting Gensler scraping with Puppeteer...');
      
      // Launch browser with increased timeout
      browser = await puppeteer.launch({
        headless: 'new',
        protocolTimeout: 180000, // 3 minutes
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-accelerated-2d-canvas',
          '--disable-gpu',
          '--window-size=1920x1080'
        ]
      });

      const page = await browser.newPage();
      
      // Set longer timeout for page operations
      page.setDefaultTimeout(120000); // 2 minutes
      page.setDefaultNavigationTimeout(120000);
      
      // Set viewport and user agent
      await page.setViewport({ width: 1920, height: 1080 });
      await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');

      // Block unnecessary resources for faster loading
      await page.setRequestInterception(true);
      page.on('request', (req) => {
        const resourceType = req.resourceType();
        if (resourceType === 'font' || resourceType === 'media' || resourceType === 'stylesheet') {
          req.abort();
        } else {
          req.continue();
        }
      });

      console.log('🌐 Navigating to Gensler projects page...');
      await page.goto('https://www.gensler.com/projects/all', {
        waitUntil: 'domcontentloaded', // Changed from networkidle2 for faster load
        timeout: 60000
      });

      // Wait for project items to load
      console.log('⏳ Waiting for projects to load...');
      await page.waitForSelector('.filter__item', { timeout: 30000 }).catch(() => {
        console.log('⚠️ Timeout waiting for .filter__item, continuing anyway...');
      });

      await this.delay(3000);

      // Scroll to load lazy-loaded content with shorter scroll
      console.log('📜 Scrolling to load all projects...');
      await this.autoScrollOptimized(page);

      // Extract projects data with exact Gensler selectors
      console.log('📊 Extracting project data...');
      const projects = await page.evaluate(() => {
        const projectElements = document.querySelectorAll('.filter__item');
        const extractedProjects = [];

        projectElements.forEach((element) => {
          try {
            // Find title - exact selector from your inspect
            const titleElement = element.querySelector('.filter__item__main-link');
            const title = titleElement ? titleElement.textContent.trim() : '';

            // Find description - exact selector from your inspect
            const descElement = element.querySelector('.filter__item__summary');
            const description = descElement ? descElement.textContent.trim() : '';

            // Find image - handles both data-src and src
            let imageUrl = '';
            const imgElement = element.querySelector('img.lazyloaded, img[data-src]');
            if (imgElement) {
              imageUrl = imgElement.src || imgElement.getAttribute('data-src') || '';
            }

            // Find project URL
            const projectUrl = titleElement ? titleElement.href : '';

            // Extract location (if exists in filter__item)
            const locationElement = element.querySelector('.filter__item__location, .location');
            const location = locationElement ? locationElement.textContent.trim() : '';

            // Extract type/category (if exists)
            const typeElement = element.querySelector('.filter__item__type, .type');
            const type = typeElement ? typeElement.textContent.trim() : '';

            // Only add if we have minimum required data
            if (title && projectUrl) {
              extractedProjects.push({
                title,
                description,
                imageUrl,
                projectUrl,
                location,
                type
              });
            }
          } catch (error) {
            console.error('Error parsing project element:', error);
          }
        });

        return extractedProjects;
      });

      console.log(`✅ Found ${projects.length} projects from Gensler`);

      // Transform data to match schema
      const transformedProjects = projects.map(proj => ({
        title: proj.title,
        description: proj.description || 'Architecture and design project by Gensler',
        client: '',
        type: proj.type || 'Architecture & Design',
        year: this.extractYear(proj.description),
        location: proj.location || this.extractLocation(proj.description),
        features: this.extractFeatures(proj.description),
        images: proj.imageUrl ? [this.ensureAbsoluteUrl(proj.imageUrl, 'https://www.gensler.com')] : [],
        source_url: proj.projectUrl,
        website: 'gensler'
      }));

      await browser.close();
      return transformedProjects;

    } catch (error) {
      console.error('❌ Gensler scraping failed:', error.message);
      if (browser) await browser.close();
      return [];
    }
  }

  // Optimized auto-scroll function with timeout protection
  async autoScrollOptimized(page) {
    try {
      await page.evaluate(async () => {
        await new Promise((resolve) => {
          let totalHeight = 0;
          const distance = 500; // Faster scrolling
          let scrollAttempts = 0;
          const maxScrolls = 50; // Maximum 50 scrolls to prevent infinite loop
          
          const timer = setInterval(() => {
            const scrollHeight = document.body.scrollHeight;
            window.scrollBy(0, distance);
            totalHeight += distance;
            scrollAttempts++;

            // Stop if reached bottom or max attempts
            if (totalHeight >= scrollHeight || scrollAttempts >= maxScrolls) {
              clearInterval(timer);
              resolve();
            }
          }, 150); // Faster interval
        });
      });
      
      // Scroll back to top
      await page.evaluate(() => window.scrollTo(0, 0));
      await this.delay(1000);
      
    } catch (error) {
      console.log('⚠️ Auto-scroll had an issue, continuing anyway...');
    }
  }

  // Helper functions
  slugify(text) {
    return text
      .toLowerCase()
      .replace(/[^\w\s-]/g, '')
      .replace(/\s+/g, '-');
  }

  ensureAbsoluteUrl(url, baseUrl) {
    if (!url) return '';
    if (url.startsWith('http')) return url;
    if (url.startsWith('//')) return `https:${url}`;
    if (url.startsWith('/')) return `${baseUrl}${url}`;
    return `${baseUrl}/${url}`;
  }

  extractYear(text) {
    if (!text) return '';
    const yearMatch = text.match(/\b(19|20)\d{2}\b/);
    return yearMatch ? yearMatch[0] : '';
  }

  extractLocation(text) {
    if (!text) return '';
    const locationPatterns = [
      /in\s+([^,.]+)/i,
      /at\s+([^,.]+)/i,
      /located\s+in\s+([^,.]+)/i,
      /([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*,\s*[A-Z]{2})/
    ];
    
    for (const pattern of locationPatterns) {
      const match = text.match(pattern);
      if (match) return match[1].trim();
    }
    
    return '';
  }

  extractFeatures(text) {
    if (!text) return ['Architectural Design'];
    
    const features = [];
    const keywords = [
      'sustainable', 'green', 'innovation', 'design', 'engineering',
      'construction', 'planning', 'consultancy', 'development',
      'renovation', 'restoration', 'modern', 'contemporary',
      'LEED', 'net-zero', 'mixed-use', 'workplace', 'retail',
      'hospitality', 'healthcare', 'education', 'residential'
    ];
    
    const textLower = text.toLowerCase();
    keywords.forEach(keyword => {
      if (textLower.includes(keyword.toLowerCase())) {
        features.push(keyword.charAt(0).toUpperCase() + keyword.slice(1));
      }
    });
    
    return features.length > 0 ? [...new Set(features)] : ['Architectural Design'];
  }

  // Save projects to database with better error handling
  async saveProjects(projects) {
    const savedProjects = [];
    let skippedCount = 0;
    
    console.log(`💾 Saving ${projects.length} projects to database...`);
    
    for (const projectData of projects) {
      try {
        // Check if project already exists
        const existingProject = await Project.findOne({
          source_url: projectData.source_url
        });

        if (!existingProject) {
          const project = new Project(projectData);
          await project.save();
          savedProjects.push(project);
          console.log(`✅ Saved: ${project.title.substring(0, 50)}...`);
        } else {
          skippedCount++;
          console.log(`⏭️ Skipped (already exists): ${projectData.title.substring(0, 50)}...`);
        }
      } catch (error) {
        console.error(`❌ Failed to save: ${projectData.title.substring(0, 50)}`, error.message);
      }
    }

    console.log(`\n📊 Save Summary: ${savedProjects.length} new, ${skippedCount} skipped`);
    return savedProjects;
  }

  // Main scraping function
  async scrapeAllWebsites() {
    const startTime = Date.now();
    const results = {
      totalFound: 0,
      totalSaved: 0,
      websiteResults: []
    };

    console.log('🚀 Starting AEC websites scraping...');

    for (const website of this.websites) {
      if (!website.enabled) continue;

      console.log(`\n${'='.repeat(60)}`);
      console.log(`🌐 Processing: ${website.name.toUpperCase()}`);
      console.log(`${'='.repeat(60)}`);
      
      try {
        await this.delay(2000); // Rate limiting
        
        let projects = [];
        
        switch (website.name) {
          case 'gensler':
            projects = await this.scrapeGensler();
            break;
          case 'foster':
            const { fosterScraper } = await import('./fosterScraper.js');
            projects = await fosterScraper.scrapeFosterProjects();
            break;
          // Add other scrapers
          default:
            console.log(`⚠️ Scraper for ${website.name} not implemented yet`);
            continue;
        }

        const savedProjects = await this.saveProjects(projects);
        
        // Log results
        await ScrapingLog.create({
          website: website.name,
          status: projects.length > 0 ? 'success' : 'partial',
          projectsFound: projects.length,
          projectsAdded: savedProjects.length,
          duration: Date.now() - startTime
        });

        results.websiteResults.push({
          website: website.name,
          found: projects.length,
          saved: savedProjects.length,
          skipped: projects.length - savedProjects.length
        });

        results.totalFound += projects.length;
        results.totalSaved += savedProjects.length;

        console.log(`\n✅ ${website.name.toUpperCase()} COMPLETED`);
        console.log(`   Found: ${projects.length} | Saved: ${savedProjects.length} | Skipped: ${projects.length - savedProjects.length}`);

      } catch (error) {
        console.error(`❌ Failed to scrape ${website.name}:`, error.message);
        
        await ScrapingLog.create({
          website: website.name,
          status: 'failed',
          error: error.message,
          duration: Date.now() - startTime
        });

        results.websiteResults.push({
          website: website.name,
          error: error.message
        });
      }
    }

    const totalDuration = ((Date.now() - startTime) / 1000).toFixed(2);
    console.log(`\n${'='.repeat(60)}`);
    console.log(`🎉 SCRAPING COMPLETED`);
    console.log(`${'='.repeat(60)}`);
    console.log(`⏱️  Duration: ${totalDuration}s`);
    console.log(`📊 Total Found: ${results.totalFound}`);
    console.log(`💾 Total Saved: ${results.totalSaved}`);
    console.log(`${'='.repeat(60)}\n`);

    return results;
  }
}

export const aecScrapingService = new AECScrapingService();


// // services/aecScrapingService.js
// import axios from 'axios';
// import * as cheerio from 'cheerio';
// import puppeteer from 'puppeteer';
// import { Project } from '../Models/Project.js';
// import { ScrapingLog } from '../Models/ScrapingLog.js';

// class AECScrapingService {
//   constructor() {
//     this.axiosInstance = axios.create({
//       timeout: 30000,
//       headers: {
//         'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
//         'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
//         'Accept-Language': 'en-US,en;q=0.5',
//         'Accept-Encoding': 'gzip, deflate, br',
//         'Connection': 'keep-alive',
//       }
//     });

//     this.websites = [
//       {
//         name: 'gensler',
//         url: 'https://www.gensler.com/projects/all',
//         enabled: true
//       },
//     ];
//   }

//   // Delay function for rate limiting
//   async delay(ms) {
//     return new Promise(resolve => setTimeout(resolve, ms));
//   }

//   // Make request with retry logic
//   async makeRequest(url, retries = 3) {
//     for (let attempt = 1; attempt <= retries; attempt++) {
//       try {
//         console.log(`🔍 Attempt ${attempt} for ${url}`);
//         const response = await this.axiosInstance.get(url);
//         return response;
//       } catch (error) {
//         if (attempt === retries) {
//           throw error;
//         }
//         console.log(`⚠️ Attempt ${attempt} failed, retrying in 2s...`);
//         await this.delay(2000);
//       }
//     }
//   }

//   // IMPROVED Gensler Scraper with Puppeteer
//   async scrapeGensler() {
//     let browser;
//     try {
//       console.log('🏗️ Starting Gensler scraping with Puppeteer...');
      
//       // Launch browser
//       browser = await puppeteer.launch({
//         headless: 'new',
//         args: [
//           '--no-sandbox',
//           '--disable-setuid-sandbox',
//           '--disable-dev-shm-usage',
//           '--disable-accelerated-2d-canvas',
//           '--disable-gpu',
//           '--window-size=1920x1080'
//         ]
//       });

//       const page = await browser.newPage();
      
//       // Set viewport and user agent
//       await page.setViewport({ width: 1920, height: 1080 });
//       await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');

//       // Block unnecessary resources for faster loading
//       await page.setRequestInterception(true);
//       page.on('request', (req) => {
//         const resourceType = req.resourceType();
//         if (resourceType === 'font' || resourceType === 'media') {
//           req.abort();
//         } else {
//           req.continue();
//         }
//       });

//       console.log('🌐 Navigating to Gensler projects page...');
//       await page.goto('https://www.gensler.com/projects/all', {
//         waitUntil: 'networkidle2',
//         timeout: 60000
//       });

//       // Wait for content to load
//       await this.delay(3000);

//       // Scroll to load lazy-loaded content
//       console.log('📜 Scrolling to load all projects...');
//       await this.autoScroll(page);

//       // Extract projects data
//       console.log('📊 Extracting project data...');
//       const projects = await page.evaluate(() => {
//         const projectElements = document.querySelectorAll('.project-card, .card, [class*="project"], [class*="Project"]');
//         const extractedProjects = [];

//         projectElements.forEach((element) => {
//           try {
//             // Find title
//             const titleElement = element.querySelector('h2, h3, h4, .title, [class*="title"], [class*="Title"]');
//             const title = titleElement ? titleElement.textContent.trim() : '';

//             // Find description
//             const descElement = element.querySelector('p, .description, .excerpt, [class*="description"], [class*="Description"]');
//             const description = descElement ? descElement.textContent.trim() : '';

//             // Find image
//             let imageUrl = '';
//             const imgElement = element.querySelector('img');
//             if (imgElement) {
//               imageUrl = imgElement.src || imgElement.dataset.src || imgElement.dataset.lazy || '';
              
//               // Handle background images
//               if (!imageUrl) {
//                 const bgElement = element.querySelector('[style*="background-image"]');
//                 if (bgElement) {
//                   const bgStyle = bgElement.style.backgroundImage;
//                   const urlMatch = bgStyle.match(/url\(['"]?(.*?)['"]?\)/);
//                   if (urlMatch) imageUrl = urlMatch[1];
//                 }
//               }
//             }

//             // Find project URL
//             const linkElement = element.querySelector('a');
//             const projectUrl = linkElement ? linkElement.href : '';

//             // Extract location
//             const locationElement = element.querySelector('.location, [class*="location"], [class*="Location"]');
//             const location = locationElement ? locationElement.textContent.trim() : '';

//             // Extract type/category
//             const typeElement = element.querySelector('.type, .category, [class*="type"], [class*="Type"]');
//             const type = typeElement ? typeElement.textContent.trim() : '';

//             if (title && (imageUrl || description)) {
//               extractedProjects.push({
//                 title,
//                 description,
//                 imageUrl,
//                 projectUrl,
//                 location,
//                 type
//               });
//             }
//           } catch (error) {
//             console.error('Error parsing project element:', error);
//           }
//         });

//         return extractedProjects;
//       });

//       console.log(`✅ Found ${projects.length} projects from Gensler`);

//       // Transform data to match schema
//       const transformedProjects = projects.map(proj => ({
//         title: proj.title,
//         description: proj.description || 'Architecture and design project by Gensler',
//         client: '',
//         type: proj.type || 'Architecture & Design',
//         year: this.extractYear(proj.description),
//         location: proj.location || this.extractLocation(proj.description),
//         features: this.extractFeatures(proj.description),
//         images: proj.imageUrl ? [this.ensureAbsoluteUrl(proj.imageUrl, 'https://www.gensler.com')] : [],
//         source_url: proj.projectUrl || `https://www.gensler.com/projects/${this.slugify(proj.title)}`,
//         website: 'gensler'
//       }));

//       await browser.close();
//       return transformedProjects;

//     } catch (error) {
//       console.error('❌ Gensler scraping failed:', error.message);
//       if (browser) await browser.close();
//       return [];
//     }
//   }

//   // Auto-scroll function to load lazy content
//   async autoScroll(page) {
//     await page.evaluate(async () => {
//       await new Promise((resolve) => {
//         let totalHeight = 0;
//         const distance = 300;
//         const timer = setInterval(() => {
//           const scrollHeight = document.body.scrollHeight;
//           window.scrollBy(0, distance);
//           totalHeight += distance;

//           if (totalHeight >= scrollHeight) {
//             clearInterval(timer);
//             resolve();
//           }
//         }, 200);
//       });
//     });
//   }

//   // Helper functions
//   slugify(text) {
//     return text
//       .toLowerCase()
//       .replace(/[^\w\s-]/g, '')
//       .replace(/\s+/g, '-');
//   }

//   ensureAbsoluteUrl(url, baseUrl) {
//     if (!url) return '';
//     if (url.startsWith('http')) return url;
//     if (url.startsWith('//')) return `https:${url}`;
//     if (url.startsWith('/')) return `${baseUrl}${url}`;
//     return `${baseUrl}/${url}`;
//   }

//   extractYear(text) {
//     if (!text) return '';
//     const yearMatch = text.match(/\b(19|20)\d{2}\b/);
//     return yearMatch ? yearMatch[0] : '';
//   }

//   extractLocation(text) {
//     if (!text) return '';
//     const locationPatterns = [
//       /in\s+([^,.]+)/i,
//       /at\s+([^,.]+)/i,
//       /located\s+in\s+([^,.]+)/i,
//       /([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*,\s*[A-Z]{2})/
//     ];
    
//     for (const pattern of locationPatterns) {
//       const match = text.match(pattern);
//       if (match) return match[1].trim();
//     }
    
//     return '';
//   }

//   extractFeatures(text) {
//     if (!text) return ['Architectural Design'];
    
//     const features = [];
//     const keywords = [
//       'sustainable', 'green', 'innovation', 'design', 'engineering',
//       'construction', 'planning', 'consultancy', 'development',
//       'renovation', 'restoration', 'modern', 'contemporary',
//       'LEED', 'net-zero', 'mixed-use', 'workplace', 'retail',
//       'hospitality', 'healthcare', 'education', 'residential'
//     ];
    
//     const textLower = text.toLowerCase();
//     keywords.forEach(keyword => {
//       if (textLower.includes(keyword.toLowerCase())) {
//         features.push(keyword.charAt(0).toUpperCase() + keyword.slice(1));
//       }
//     });
    
//     return features.length > 0 ? [...new Set(features)] : ['Architectural Design'];
//   }

//   // Save projects to database with better error handling
//   async saveProjects(projects) {
//     const savedProjects = [];
//     let skippedCount = 0;
    
//     console.log(`💾 Saving ${projects.length} projects to database...`);
    
//     for (const projectData of projects) {
//       try {
//         // Check if project already exists
//         const existingProject = await Project.findOne({
//           source_url: projectData.source_url
//         });

//         if (!existingProject) {
//           const project = new Project(projectData);
//           await project.save();
//           savedProjects.push(project);
//           console.log(`✅ Saved: ${project.title.substring(0, 50)}...`);
//         } else {
//           skippedCount++;
//           console.log(`⏭️ Skipped (already exists): ${projectData.title.substring(0, 50)}...`);
//         }
//       } catch (error) {
//         console.error(`❌ Failed to save: ${projectData.title.substring(0, 50)}`, error.message);
//       }
//     }

//     console.log(`\n📊 Save Summary: ${savedProjects.length} new, ${skippedCount} skipped`);
//     return savedProjects;
//   }

//   // Main scraping function
//   async scrapeAllWebsites() {
//     const startTime = Date.now();
//     const results = {
//       totalFound: 0,
//       totalSaved: 0,
//       websiteResults: []
//     };

//     console.log('🚀 Starting AEC websites scraping...');

//     for (const website of this.websites) {
//       if (!website.enabled) continue;

//       console.log(`\n${'='.repeat(60)}`);
//       console.log(`🌐 Processing: ${website.name.toUpperCase()}`);
//       console.log(`${'='.repeat(60)}`);
      
//       try {
//         await this.delay(2000); // Rate limiting
        
//         let projects = [];
        
//         switch (website.name) {
//           case 'gensler':
//             projects = await this.scrapeGensler();
//             break;
//           // Add other scrapers
//           default:
//             console.log(`⚠️ Scraper for ${website.name} not implemented yet`);
//             continue;
//         }

//         const savedProjects = await this.saveProjects(projects);
        
//         // Log results
//         await ScrapingLog.create({
//           website: website.name,
//           status: projects.length > 0 ? 'success' : 'partial',
//           projectsFound: projects.length,
//           projectsAdded: savedProjects.length,
//           duration: Date.now() - startTime
//         });

//         results.websiteResults.push({
//           website: website.name,
//           found: projects.length,
//           saved: savedProjects.length,
//           skipped: projects.length - savedProjects.length
//         });

//         results.totalFound += projects.length;
//         results.totalSaved += savedProjects.length;

//         console.log(`\n✅ ${website.name.toUpperCase()} COMPLETED`);
//         console.log(`   Found: ${projects.length} | Saved: ${savedProjects.length} | Skipped: ${projects.length - savedProjects.length}`);

//       } catch (error) {
//         console.error(`❌ Failed to scrape ${website.name}:`, error.message);
        
//         await ScrapingLog.create({
//           website: website.name,
//           status: 'failed',
//           error: error.message,
//           duration: Date.now() - startTime
//         });

//         results.websiteResults.push({
//           website: website.name,
//           error: error.message
//         });
//       }
//     }

//     const totalDuration = ((Date.now() - startTime) / 1000).toFixed(2);
//     console.log(`\n${'='.repeat(60)}`);
//     console.log(`🎉 SCRAPING COMPLETED`);
//     console.log(`${'='.repeat(60)}`);
//     console.log(`⏱️  Duration: ${totalDuration}s`);
//     console.log(`📊 Total Found: ${results.totalFound}`);
//     console.log(`💾 Total Saved: ${results.totalSaved}`);
//     console.log(`${'='.repeat(60)}\n`);

//     return results;
//   }
// }

// export const aecScrapingService = new AECScrapingService();


// // services/aecScrapingService.js
// import puppeteer from 'puppeteer';
// import * as cheerio from 'cheerio';
// import { Project } from '../Models/Project.js';
// import { ScrapingLog } from '../Models/ScrapingLog.js';
// import { genslerScraper } from './genslerScraper.js';

// class AECScrapingService {
//   constructor() {
//     this.browser = null;
//     this.websites = [
//        {
//         name: 'gensler',
//         url: 'https://www.gensler.com/projects',
//         enabled: true,
//         scraper: 'gensler' // Special scraper for Gensler
//       },
//       // Start with fewer for testing
//     ];
//   }


//  async scrapeAllWebsites() {
//     const startTime = Date.now();
//     const results = {
//       totalFound: 0,
//       totalSaved: 0,
//       websiteResults: []
//     };

//     console.log('Starting AEC websites scraping...');

//     try {
//       for (const website of this.websites) {
//         if (!website.enabled) continue;

//         console.log(`\n Processing ${website.name}...`);
        
//         try {
//           let projects = [];
          
//           // Use specialized scraper for Gensler
//           if (website.scraper === 'gensler') {
//             projects = await genslerScraper.scrapeGenslerProjects();
//           } else {
//             projects = await this.scrapeWithPuppeteer(website);
//           }
          
//           const savedProjects = await this.saveProjects(projects);
          
//           results.websiteResults.push({
//             website: website.name,
//             found: projects.length,
//             saved: savedProjects.length
//           });

//           results.totalFound += projects.length;
//           results.totalSaved += savedProjects.length;

//           console.log(`${website.name}: ${projects.length} found, ${savedProjects.length} saved`);

//           await new Promise(resolve => setTimeout(resolve, 5000));

//         } catch (error) {
//           console.error(` ${website.name} failed:`, error.message);
//           results.websiteResults.push({ website: website.name, error: error.message });
//         }
//       }

//       console.log(`\n Completed in ${Date.now() - startTime}ms`);
//       console.log(` Total: ${results.totalFound} found, ${results.totalSaved} saved`);

//       return results;

//     } finally {
//       await this.closeBrowser();
//     }
//   }







//   async initBrowser() {
//     if (!this.browser) {
//       this.browser = await puppeteer.launch({
//         headless: true,
//         args: [
//           '--no-sandbox',
//           '--disable-setuid-sandbox',
//           '--disable-dev-shm-usage'
//         ]
//       });
//     }
//     return this.browser;
//   }

//   async closeBrowser() {
//     if (this.browser) {
//       await this.browser.close();
//       this.browser = null;
//     }
//   }

//   // Get all links from the page and filter project links
//   async extractProjectLinks(page, website) {
//     console.log(' Extracting project links...');
    
//     const links = await page.$$eval('a', anchors => 
//       anchors.map(a => ({
//         href: a.href,
//         text: a.textContent.trim(),
//         title: a.title || a.textContent.trim()
//       }))
//     );

//     // Filter project links
//     const projectLinks = links.filter(link => {
//       const href = link.href.toLowerCase();
//       const text = link.text.toLowerCase();
      
//       // Common project indicators
//       const projectIndicators = [
//         '/project', '/portfolio', '/work', '/case-study',
//         '/project/', '/portfolio/', '/work/', '/case-study/',
//         'project-', 'portfolio-'
//       ];

//       return projectIndicators.some(indicator => 
//         href.includes(indicator) || text.includes('project') || text.includes('portfolio')
//       ) && href.includes(website.url.split('/')[2]); // Same domain
//     });

//     console.log(`📎 Found ${projectLinks.length} potential project links`);
//     return projectLinks.slice(0, 10); // Limit to 10 for testing
//   }

//   // Scrape individual project page
//   async scrapeProjectPage(page, projectUrl, website) {
//     try {
//       console.log(` Scraping project: ${projectUrl}`);
      
//       await page.goto(projectUrl, { 
//         waitUntil: 'domcontentloaded',
//         timeout: 60000 
//       });

//       await new Promise(resolve => setTimeout(resolve, 3000));

//       const content = await page.content();
//       const $ = cheerio.load(content);

//       // Extract project data with better selectors
//       const projectData = {
//         title: this.extractProjectTitle($),
//         description: this.extractProjectDescription($),
//         images: this.extractProjectImages($, website.url),
//         client: this.extractClient($),
//         year: this.extractProjectYear($),
//         location: this.extractProjectLocation($),
//         features: this.extractProjectFeatures($),
//         source_url: projectUrl,
//         website: website.name
//       };

//       // Validate project data
//       if (!projectData.title || projectData.title.length < 3) {
//         console.log(' Invalid project title, skipping');
//         return null;
//       }

//       if (projectData.images.length === 0) {
//         console.log(' No images found for project');
//       }

//       console.log(` Project: ${projectData.title}`);
//       console.log(`   Images: ${projectData.images.length}`);
//       console.log(`   Description: ${projectData.description.substring(0, 50)}...`);

//       return projectData;

//     } catch (error) {
//       console.error(` Failed to scrape project page: ${error.message}`);
//       return null;
//     }
//   }

//   // Improved title extraction
//   extractProjectTitle($) {
//     const titleSelectors = [
//       'h1',
//       '.project-title',
//       '.page-title',
//       '.entry-title',
//       '[class*="title"]',
//       '.hero-title',
//       '.banner-title'
//     ];

//     for (const selector of titleSelectors) {
//       const title = $(selector).first().text().trim();
//       if (title && title.length > 3 && title.length < 100) {
//         return title;
//       }
//     }

//     // Fallback to meta title
//     const metaTitle = $('title').text().trim();
//     if (metaTitle && !metaTitle.includes('Home') && !metaTitle.includes('|')) {
//       return metaTitle.split('|')[0].trim();
//     }

//     return '';
//   }

//   // Improved description extraction
//   extractProjectDescription($) {
//     const descSelectors = [
//       '.project-description',
//       '.entry-content',
//       '.project-content',
//       '.description',
//       '[class*="desc"]',
//       '.excerpt',
//       '.summary',
//       'meta[name="description"]',
//       'meta[property="og:description"]'
//     ];

//     for (const selector of descSelectors) {
//       if (selector.startsWith('meta')) {
//         const content = $(selector).attr('content');
//         if (content && content.length > 20) {
//           return content;
//         }
//       } else {
//         const text = $(selector).first().text().trim();
//         if (text && text.length > 20) {
//           return text;
//         }
//       }
//     }

//     // Get first meaningful paragraph
//     const paragraphs = $('p').map((i, el) => $(el).text().trim()).get();
//     const meaningfulPara = paragraphs.find(p => p.length > 50 && p.length < 500);
    
//     return meaningfulPara || 'Architecture and design project';
//   }

//   // Improved image extraction
//   extractProjectImages($, baseUrl) {
//     const images = [];
    
//     // Priority selectors for project images
//     const imageSelectors = [
//       '.project-image img',
//       '.gallery img',
//       '.slideshow img',
//       '.carousel img',
//       '.hero-image img',
//       '.banner-image img',
//       '.featured-image img',
//       'main img',
//       '.content img',
//       '.project-gallery img'
//     ];

//     // Try priority selectors first
//     for (const selector of imageSelectors) {
//       $(selector).each((i, img) => {
//         if (images.length >= 5) return false; // Limit to 5 images
        
//         const src = $(img).attr('src') || $(img).attr('data-src') || $(img).attr('data-lazy');
//         if (src) {
//           const absoluteUrl = this.ensureAbsoluteUrl(src, baseUrl);
//           if (this.isValidImage(absoluteUrl)) {
//             images.push(absoluteUrl);
//           }
//         }
//       });
      
//       if (images.length > 0) break;
//     }

//     // Fallback: all images in main content
//     if (images.length === 0) {
//       $('img').each((i, img) => {
//         if (images.length >= 3) return false;
        
//         const src = $(img).attr('src');
//         if (src && this.isValidImage(src)) {
//           const absoluteUrl = this.ensureAbsoluteUrl(src, baseUrl);
//           images.push(absoluteUrl);
//         }
//       });
//     }

//     return images;
//   }

//   // Validate image URL
//   isValidImage(url) {
//     if (!url) return false;
    
//     const invalidPatterns = [
//       'logo', 'icon', 'avatar', 'spinner', 'loading',
//       'placeholder', 'blank', 'pixel', 'tracking'
//     ];
    
//     const validExtensions = ['.jpg', '.jpeg', '.png', '.webp', '.gif'];
    
//     const hasValidExtension = validExtensions.some(ext => 
//       url.toLowerCase().includes(ext)
//     );
    
//     const hasInvalidPattern = invalidPatterns.some(pattern =>
//       url.toLowerCase().includes(pattern)
//     );
    
//     return hasValidExtension && !hasInvalidPattern;
//   }

//   extractClient($) {
//     const clientSelectors = [
//       '.client',
//       '.project-client',
//       '[class*="client"]',
//       '.company',
//       '.customer'
//     ];

//     for (const selector of clientSelectors) {
//       const client = $(selector).first().text().trim();
//       if (client && client.length > 0) {
//         return client;
//       }
//     }
//     return '';
//   }

//   extractProjectYear($) {
//     const yearSelectors = [
//       '.year',
//       '.project-year',
//       '.date',
//       '.completion-date',
//       '[class*="year"]'
//     ];

//     for (const selector of yearSelectors) {
//       const text = $(selector).first().text().trim();
//       const yearMatch = text.match(/\b(19|20)\d{2}\b/);
//       if (yearMatch) return yearMatch[0];
//     }
    
//     // Try to find year in content
//     const content = $('body').text();
//     const yearMatch = content.match(/\b(20\d{2}|19\d{2})\b/);
//     return yearMatch ? yearMatch[0] : new Date().getFullYear().toString();
//   }

//   extractProjectLocation($) {
//     const locationSelectors = [
//       '.location',
//       '.project-location',
//       '.address',
//       '[class*="location"]',
//       '.place'
//     ];

//     for (const selector of locationSelectors) {
//       const location = $(selector).first().text().trim();
//       if (location && location.length > 0) {
//         return location;
//       }
//     }
//     return '';
//   }

//   extractProjectFeatures($) {
//     const features = [];
//     const featureSelectors = [
//       '.features',
//       '.project-features',
//       '.highlights',
//       '.specifications',
//       '[class*="feature"]'
//     ];

//     // Extract from feature lists
//     for (const selector of featureSelectors) {
//       $(selector).find('li, .feature-item').each((i, el) => {
//         const feature = $(el).text().trim();
//         if (feature && feature.length > 0) {
//           features.push(feature);
//         }
//       });
//     }

//     return features.length > 0 ? features : ['Architectural Design'];
//   }

//   ensureAbsoluteUrl(url, baseUrl) {
//     if (!url) return '';
//     if (url.startsWith('http')) return url;
//     if (url.startsWith('//')) return `https:${url}`;
//     if (url.startsWith('/')) {
//       const domain = baseUrl.split('/').slice(0, 3).join('/');
//       return `${domain}${url}`;
//     }
//     return `${baseUrl}/${url}`;
//   }

//   // Main scraping function - Now scrapes individual project pages
//   async scrapeWithPuppeteer(website) {
//     let page = null;
//     const projects = [];
    
//     try {
//       console.log(`\n Scraping ${website.name}...`);
      
//       const browser = await this.initBrowser();
//       page = await browser.newPage();
      
//       await page.setViewport({ width: 1920, height: 1080 });
//       await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
      
//       console.log(` Navigating to ${website.url}`);
//       await page.goto(website.url, { 
//         waitUntil: 'domcontentloaded',
//         timeout: 60000 
//       });

//       await new Promise(resolve => setTimeout(resolve, 5000));

//       // Get project links instead of trying to parse everything on one page
//       const projectLinks = await this.extractProjectLinks(page, website);
      
//       if (projectLinks.length === 0) {
//         console.log(' No project links found');
//         return [];
//       }

//       console.log(`📎 Found ${projectLinks.length} project links, scraping them...`);

//       // Scrape each project page individually
//       for (let i = 0; i < Math.min(projectLinks.length, 5); i++) { // Limit to 5 for testing
//         const link = projectLinks[i];
//         console.log(`\n${i + 1}/${Math.min(projectLinks.length, 5)}: ${link.text}`);
        
//         const projectData = await this.scrapeProjectPage(page, link.href, website);
        
//         if (projectData) {
//           projects.push(projectData);
//         }

//         // Delay between project pages
//         await new Promise(resolve => setTimeout(resolve, 2000));
//       }

//       console.log(` Successfully scraped ${projects.length} projects from ${website.name}`);
//       return projects;

//     } catch (error) {
//       console.error(` Scraping failed for ${website.name}:`, error.message);
//       return [];
//     } finally {
//       if (page) {
//         await page.close();
//       }
//     }
//   }

//   async saveProjects(projects) {
//     const savedProjects = [];
    
//     for (const projectData of projects) {
//       try {
//         // More strict validation
//         if (!projectData.title || projectData.title.length < 3) {
//           console.log(` Invalid title, skipping: ${projectData.title}`);
//           continue;
//         }

//         // Check if project already exists
//         const existingProject = await Project.findOne({
//           $or: [
//             { source_url: projectData.source_url },
//             { title: projectData.title }
//           ]
//         });

//         if (!existingProject) {
//           const project = new Project(projectData);
//           await project.save();
//           savedProjects.push(project);
//           console.log(` Saved: ${project.title} (${project.images.length} images)`);
//         } else {
//           console.log(` Already exists: ${projectData.title}`);
//         }
//       } catch (error) {
//         console.error(` Failed to save "${projectData.title}":`, error.message);
//       }
//     }

//     return savedProjects;
//   }

//   async scrapeAllWebsites() {
//     const startTime = Date.now();
//     const results = {
//       totalFound: 0,
//       totalSaved: 0,
//       websiteResults: []
//     };

//     console.log(' Starting improved project scraping...');

//     try {
//       for (const website of this.websites) {
//         if (!website.enabled) continue;

//         try {
//           const projects = await this.scrapeWithPuppeteer(website);
//           const savedProjects = await this.saveProjects(projects);
          
//           await ScrapingLog.create({
//             website: website.name,
//             status: projects.length > 0 ? 'success' : 'partial',
//             projectsFound: projects.length,
//             projectsAdded: savedProjects.length
//           });

//           results.websiteResults.push({
//             website: website.name,
//             found: projects.length,
//             saved: savedProjects.length
//           });

//           results.totalFound += projects.length;
//           results.totalSaved += savedProjects.length;

//           console.log(` ${website.name}: ${projects.length} found, ${savedProjects.length} saved`);

//           await new Promise(resolve => setTimeout(resolve, 5000));

//         } catch (error) {
//           console.error(` ${website.name} failed:`, error.message);
//           results.websiteResults.push({ website: website.name, error: error.message });
//         }
//       }

//       console.log(`\n Completed in ${Date.now() - startTime}ms`);
//       console.log(` Total: ${results.totalFound} found, ${results.totalSaved} saved`);

//       return results;

//     } finally {
//       await this.closeBrowser();
//     }
//   }

//   // Test specific website
//   async testWebsite(websiteName) {
//     const website = this.websites.find(w => w.name === websiteName);
//     if (!website) {
//       console.log(` Website ${websiteName} not found`);
//       return;
//     }

//     console.log(` Testing ${websiteName}...`);
//     const projects = await this.scrapeWithPuppeteer(website);
    
//     console.log(` Results for ${websiteName}:`);
//     projects.forEach((p, i) => {
//       console.log(`${i + 1}. ${p.title}`);
//       console.log(`   Images: ${p.images.length}`);
//       console.log(`   URL: ${p.source_url}`);
//       console.log(`   Desc: ${p.description.substring(0, 80)}...`);
//       console.log('---');
//     });
    
//     return projects;
//   }
// }

// export const aecScrapingService = new AECScrapingService();



// class AECScrapingService {
//   constructor() {
//     this.browser = null;
//     this.websites = [
//       {
//         name: 'populous',
//         url: 'https://populous.com/portfolio',
//         enabled: true
//       },
//       {
//         name: 'gensler',
//         url: 'https://www.gensler.com/projects',
//         enabled: true
//       },
//       {
//         name: 'fosterandpartners',
//         url: 'https://www.fosterandpartners.com/projects',
//         enabled: true
//       },
//       {
//         name: 'hok',
//         url: 'https://www.hok.com/projects',
//         enabled: true
//       }
//       // Start with fewer websites for testing
//     ];
//   }

//   async initBrowser() {
//     if (!this.browser) {
//       this.browser = await puppeteer.launch({
//         headless: true,
//         args: [
//           '--no-sandbox',
//           '--disable-setuid-sandbox',
//           '--disable-dev-shm-usage',
//           '--disable-accelerated-2d-canvas',
//           '--no-first-run',
//           '--no-zygote',
//           '--disable-gpu'
//         ]
//       });
//     }
//     return this.browser;
//   }

//   async closeBrowser() {
//     if (this.browser) {
//       await this.browser.close();
//       this.browser = null;
//     }
//   }

//   // Smart element detection
//   async findProjectElements(page) {
//     console.log('🔍 Smart element detection started...');
    
//     // Try multiple strategies to find project elements
//     const strategies = [
//       // Strategy 1: Look for grid/list containers
//       async () => {
//         const containers = await page.$$eval('.grid, .list, .portfolio, .projects, .works, .items', 
//           elements => elements.map(el => ({
//             html: el.outerHTML,
//             children: el.children.length
//           }))
//         );
//         return containers.filter(container => container.children > 0);
//       },
      
//       // Strategy 2: Look for elements with images and text
//       async () => {
//         const elements = await page.$$eval('*', allElements => {
//           return allElements
//             .filter(el => {
//               const hasImg = el.querySelector('img');
//               const hasText = el.textContent.trim().length > 10;
//               const isVisible = el.offsetWidth > 0 && el.offsetHeight > 0;
//               return hasImg && hasText && isVisible;
//             })
//             .map(el => ({
//               html: el.outerHTML,
//               text: el.textContent.trim().substring(0, 100)
//             }));
//         });
//         return elements;
//       },
      
//       // Strategy 3: Look for cards or items
//       async () => {
//         const selectors = [
//           '[class*="card"]',
//           '[class*="item"]',
//           '[class*="project"]',
//           '[class*="portfolio"]',
//           '[class*="work"]',
//           'article',
//           'section'
//         ];
        
//         for (const selector of selectors) {
//           const elements = await page.$$(selector);
//           if (elements.length > 0) {
//             const elementsData = await page.$$eval(selector, els => 
//               els.map(el => ({
//                 html: el.outerHTML,
//                 text: el.textContent.trim().substring(0, 100),
//                 class: el.className
//               }))
//             );
//             return elementsData.filter(el => el.text.length > 0);
//           }
//         }
//         return [];
//       }
//     ];

//     for (const strategy of strategies) {
//       try {
//         const elements = await strategy();
//         if (elements.length > 0) {
//           console.log(`✅ Strategy found ${elements.length} potential project elements`);
//           return elements;
//         }
//       } catch (error) {
//         console.log(`⚠️ Strategy failed:`, error.message);
//       }
//     }

//     console.log('❌ No project elements found with any strategy');
//     return [];
//   }

//   // Extract data from elements
//   extractProjectData(html, website) {
//     const $ = cheerio.load(html);
//     const projects = [];

//     try {
//       // Extract title
//       const title = this.extractTitle($);
//       if (!title || title.length < 3) return null;

//       // Extract description
//       const description = this.extractDescription($);

//       // Extract image
//       const image = this.extractImage($, website.url);

//       // Extract URL
//       const url = this.extractUrl($, website.url);

//       const projectData = {
//         title: title.trim(),
//         description: description.trim() || `${website.name} project`,
//         client: '',
//         type: 'Architecture & Design',
//         year: this.extractYear(description),
//         location: this.extractLocation(description),
//         features: this.extractFeatures(description),
//         images: image ? [image] : [],
//         source_url: url,
//         website: website.name
//       };

//       return projectData;
//     } catch (error) {
//       console.error('Error extracting project data:', error);
//       return null;
//     }
//   }

//   extractTitle($) {
//     const titleSelectors = [
//       'h1', 'h2', 'h3', 'h4',
//       '.title', '[class*="title"]',
//       '.heading', '[class*="heading"]',
//       '.name', '[class*="name"]',
//       'strong', 'b'
//     ];

//     for (const selector of titleSelectors) {
//       const text = $(selector).first().text().trim();
//       if (text && text.length > 0) {
//         return text;
//       }
//     }

//     // Fallback: get first meaningful text
//     const allText = $('*').text().trim();
//     const lines = allText.split('\n').map(line => line.trim()).filter(line => line.length > 0);
//     return lines[0] || '';
//   }

//   extractDescription($) {
//     const descSelectors = [
//       'p', '.description', '[class*="desc"]',
//       '.text', '[class*="text"]',
//       '.excerpt', '[class*="excerpt"]',
//       '.summary', '[class*="summary"]'
//     ];

//     for (const selector of descSelectors) {
//       const text = $(selector).first().text().trim();
//       if (text && text.length > 20) {
//         return text;
//       }
//     }
//     return '';
//   }

//   extractImage($, baseUrl) {
//     const imgSelectors = ['img', '[class*="image"]', '[class*="img"]'];
    
//     for (const selector of imgSelectors) {
//       const img = $(selector).first();
//       if (img.length > 0) {
//         const src = img.attr('src') || img.attr('data-src') || img.attr('data-lazy');
//         if (src) {
//           return this.ensureAbsoluteUrl(src, baseUrl);
//         }
//       }
//     }
//     return '';
//   }

//   extractUrl($, baseUrl) {
//     const link = $('a').first();
//     if (link.length > 0) {
//       const href = link.attr('href');
//       if (href) {
//         return this.ensureAbsoluteUrl(href, baseUrl);
//       }
//     }
//     return baseUrl;
//   }

//   ensureAbsoluteUrl(url, baseUrl) {
//     if (!url) return '';
//     if (url.startsWith('http')) return url;
//     if (url.startsWith('//')) return `https:${url}`;
//     if (url.startsWith('/')) {
//       const domain = baseUrl.split('/').slice(0, 3).join('/');
//       return `${domain}${url}`;
//     }
//     return `${baseUrl}/${url}`;
//   }

//   extractYear(text) {
//     if (!text) return new Date().getFullYear().toString();
//     const yearMatch = text.match(/\b(19|20)\d{2}\b/);
//     return yearMatch ? yearMatch[0] : new Date().getFullYear().toString();
//   }

//   extractLocation(text) {
//     if (!text) return '';
//     const locationPatterns = [
//       /in\s+([^,.]+)/i,
//       /at\s+([^,.]+)/i,
//       /located\s+in\s+([^,.]+)/i
//     ];
    
//     for (const pattern of locationPatterns) {
//       const match = text.match(pattern);
//       if (match) return match[1].trim();
//     }
    
//     return '';
//   }

//   extractFeatures(text) {
//     if (!text) return ['Architectural Design'];
    
//     const features = [];
//     const keywords = [
//       'sustainable', 'green', 'innovation', 'design', 'engineering',
//       'construction', 'planning', 'consultancy', 'development',
//       'renovation', 'restoration', 'modern', 'contemporary'
//     ];
    
//     keywords.forEach(keyword => {
//       if (text.toLowerCase().includes(keyword)) {
//         features.push(keyword.charAt(0).toUpperCase() + keyword.slice(1));
//       }
//     });
    
//     return features.length > 0 ? features : ['Architectural Design'];
//   }

//   // Main scraping function with improved logic
//   async scrapeWithPuppeteer(website) {
//     let page = null;
    
//     try {
//       console.log(`\n🌐 Scraping ${website.name}...`);
      
//       const browser = await this.initBrowser();
//       page = await browser.newPage();
      
//       // Set up page
//       await page.setViewport({ width: 1920, height: 1080 });
//       await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
      
//       // Navigate with longer timeout
//       console.log(`🔗 Navigating to ${website.url}`);
//       await page.goto(website.url, { 
//         waitUntil: 'domcontentloaded',
//         timeout: 90000 
//       });

//       // Wait for page to load
//       console.log(`⏳ Waiting for page content...`);
//       await new Promise(resolve => setTimeout(resolve, 5000));

//       // Try to find project elements
//       const potentialElements = await this.findProjectElements(page);
      
//       if (potentialElements.length === 0) {
//         console.log(`❌ No content found on ${website.name}`);
//         return [];
//       }

//       console.log(`📁 Found ${potentialElements.length} potential elements`);

//       // Extract projects from elements
//       const projects = [];
//       for (let i = 0; i < Math.min(potentialElements.length, 10); i++) {
//         const element = potentialElements[i];
//         const projectData = this.extractProjectData(element.html, website);
        
//         if (projectData) {
//           projects.push(projectData);
//           console.log(`✅ Project ${i + 1}: ${projectData.title.substring(0, 50)}...`);
//         }
//       }

//       console.log(`🎯 Extracted ${projects.length} projects from ${website.name}`);
//       return projects;

//     } catch (error) {
//       console.error(`❌ Scraping failed for ${website.name}:`, error.message);
//       return [];
//     } finally {
//       if (page) {
//         await page.close();
//       }
//     }
//   }

//   async saveProjects(projects) {
//     const savedProjects = [];
    
//     for (const projectData of projects) {
//       try {
//         const existingProject = await Project.findOne({
//           source_url: projectData.source_url
//         });

//         if (!existingProject) {
//           const project = new Project(projectData);
//           await project.save();
//           savedProjects.push(project);
//           console.log(`💾 Saved: ${project.title}`);
//         }
//       } catch (error) {
//         console.error(`❌ Failed to save:`, error.message);
//       }
//     }

//     return savedProjects;
//   }

//   async scrapeAllWebsites() {
//     const startTime = Date.now();
//     const results = {
//       totalFound: 0,
//       totalSaved: 0,
//       websiteResults: []
//     };

//     console.log('🚀 Starting improved AEC scraping...');

//     try {
//       for (const website of this.websites) {
//         if (!website.enabled) continue;

//         try {
//           const projects = await this.scrapeWithPuppeteer(website);
//           const savedProjects = await this.saveProjects(projects);
          
//           await ScrapingLog.create({
//             website: website.name,
//             status: projects.length > 0 ? 'success' : 'partial',
//             projectsFound: projects.length,
//             projectsAdded: savedProjects.length
//           });

//           results.websiteResults.push({
//             website: website.name,
//             found: projects.length,
//             saved: savedProjects.length
//           });

//           results.totalFound += projects.length;
//           results.totalSaved += savedProjects.length;

//           console.log(`✅ ${website.name}: ${projects.length} found, ${savedProjects.length} saved`);

//           // Delay between websites
//           await new Promise(resolve => setTimeout(resolve, 3000));

//         } catch (error) {
//           console.error(`❌ ${website.name} failed:`, error.message);
//           results.websiteResults.push({ website: website.name, error: error.message });
//         }
//       }

//       console.log(`\n🎉 Completed in ${Date.now() - startTime}ms`);
//       console.log(`📊 Total: ${results.totalFound} found, ${results.totalSaved} saved`);

//       return results;

//     } finally {
//       await this.closeBrowser();
//     }
//   }

//   // Test single website
//   async testWebsite(websiteName) {
//     const website = this.websites.find(w => w.name === websiteName);
//     if (!website) {
//       console.log(`❌ Website ${websiteName} not found`);
//       return;
//     }

//     console.log(`🧪 Testing ${websiteName}...`);
//     const projects = await this.scrapeWithPuppeteer(website);
//     console.log(`🧪 Results:`, projects.map(p => ({
//       title: p.title,
//       description: p.description.substring(0, 100) + '...',
//       image: p.images[0] ? 'Yes' : 'No'
//     })));
    
//     return projects;
//   }
// }

// export const aecScrapingService = new AECScrapingService();


// // services/aecScrapingService.js
// import axios from 'axios';
// import * as cheerio from 'cheerio';
// import { Project } from '../Models/Project.js';
// import { ScrapingLog } from '../Models/ScrapingLog.js';

// class AECScrapingService {
//   constructor() {
//     this.axiosInstance = axios.create({
//       timeout: 30000,
//       headers: {
//         'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
//         'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
//         'Accept-Language': 'en-US,en;q=0.5',
//         'Accept-Encoding': 'gzip, deflate, br',
//         'Connection': 'keep-alive',
//       }
//     });

//     this.websites = [
//       {
//         name: 'populous',
//         url: 'https://populous.com/projects',
//         enabled: true
//       },
//       {
//         name: 'gensler',
//         url: 'https://www.gensler.com/projects',
//         enabled: true
//       },
//       {
//         name: 'fosterandpartners',
//         url: 'https://www.fosterandpartners.com/projects',
//         enabled: true
//       },
//       {
//         name: 'hok',
//         url: 'https://www.hok.com/projects',
//         enabled: true
//       },
//       {
//         name: 'aecom',
//         url: 'https://www.aecom.com/projects',
//         enabled: true
//       },
//       {
//         name: 'arup',
//         url: 'https://www.arup.com/projects',
//         enabled: true
//       },
//       {
//         name: 'som',
//         url: 'https://www.som.com/projects',
//         enabled: true
//       },
//       {
//         name: 'perkinswill',
//         url: 'https://perkinswill.com/work/',
//         enabled: true
//       },
//       {
//         name: 'zaha-hadid',
//         url: 'https://www.zaha-hadid.com/architecture/',
//         enabled: true
//       },
//       {
//         name: 'burohappold',
//         url: 'https://www.burohappold.com/projects',
//         enabled: true
//       },
//       {
//         name: 'wsp',
//         url: 'https://www.wsp.com/en/projects',
//         enabled: true
//       }
//     ];
//   }

//   // Delay function for rate limiting
//   async delay(ms) {
//     return new Promise(resolve => setTimeout(resolve, ms));
//   }

//   // Make request with retry logic
//   async makeRequest(url, retries = 3) {
//     for (let attempt = 1; attempt <= retries; attempt++) {
//       try {
//         console.log(`🔍 Attempt ${attempt} for ${url}`);
//         const response = await this.axiosInstance.get(url);
//         return response;
//       } catch (error) {
//         if (attempt === retries) {
//           throw error;
//         }
//         console.log(`⚠️ Attempt ${attempt} failed, retrying in 2s...`);
//         await this.delay(2000);
//       }
//     }
//   }

//   // Populous Scraper
//   async scrapePopulous() {
//     try {
//       console.log('🏗️ Scraping Populous...');
//       const response = await this.makeRequest('https://populous.com/projects');
//       const $ = cheerio.load(response.data);
      
//       const projects = [];
      
//       $('.project-item, .portfolio-item, .project-card').each((index, element) => {
//         try {
//           const title = $(element).find('.project-title, .title, h3').first().text().trim();
//           const description = $(element).find('.project-description, .description, p').first().text().trim();
//           const image = $(element).find('img').attr('src');
//           const projectUrl = $(element).find('a').attr('href');
          
//           if (title && image) {
//             const fullUrl = projectUrl.startsWith('http') ? projectUrl : `https://populous.com${projectUrl}`;
            
//             projects.push({
//               title,
//               description: description || 'Architectural design project by Populous',
//               client: '',
//               type: 'Architecture & Design',
//               year: this.extractYear(description),
//               location: this.extractLocation(description),
//               features: this.extractFeatures(description),
//               images: [this.ensureAbsoluteUrl(image, 'https://populous.com')],
//               source_url: fullUrl,
//               website: 'populous'
//             });
//           }
//         } catch (error) {
//           console.error('Error parsing Populous project:', error);
//         }
//       });

//       console.log(`✅ Found ${projects.length} projects from Populous`);
//       return projects;
//     } catch (error) {
//       console.error('❌ Populous scraping failed:', error.message);
//       return [];
//     }
//   }

//   // Gensler Scraper
//   async scrapeGensler() {
//     try {
//       console.log('🏗️ Scraping Gensler...');
//       const response = await this.makeRequest('https://www.gensler.com/projects');
//       const $ = cheerio.load(response.data);
      
//       const projects = [];
      
//       $('.project-card, .portfolio-item, .project').each((index, element) => {
//         try {
//           const title = $(element).find('.project-name, .title, h3').first().text().trim();
//           const description = $(element).find('.project-description, .excerpt, p').first().text().trim();
//           const image = $(element).find('img').attr('src') || $(element).find('img').attr('data-src');
//           const projectUrl = $(element).find('a').attr('href');
          
//           if (title) {
//             const fullUrl = projectUrl.startsWith('http') ? projectUrl : `https://www.gensler.com${projectUrl}`;
            
//             projects.push({
//               title,
//               description: description || 'Architecture and design project by Gensler',
//               client: '',
//               type: 'Architecture & Design',
//               year: this.extractYear(description),
//               location: this.extractLocation(description),
//               features: this.extractFeatures(description),
//               images: image ? [this.ensureAbsoluteUrl(image, 'https://www.gensler.com')] : [],
//               source_url: fullUrl,
//               website: 'gensler'
//             });
//           }
//         } catch (error) {
//           console.error('Error parsing Gensler project:', error);
//         }
//       });

//       console.log(`✅ Found ${projects.length} projects from Gensler`);
//       return projects;
//     } catch (error) {
//       console.error('❌ Gensler scraping failed:', error.message);
//       return [];
//     }
//   }

//   // Foster + Partners Scraper
//   async scrapeFosterAndPartners() {
//     try {
//       console.log('🏗️ Scraping Foster + Partners...');
//       const response = await this.makeRequest('https://www.fosterandpartners.com/projects');
//       const $ = cheerio.load(response.data);
      
//       const projects = [];
      
//       $('.project, .portfolio-item, .work-item').each((index, element) => {
//         try {
//           const title = $(element).find('.project-title, .title, h2, h3').first().text().trim();
//           const description = $(element).find('.project-description, .description, p').first().text().trim();
//           const image = $(element).find('img').attr('src') || $(element).find('img').attr('data-src');
//           const projectUrl = $(element).find('a').attr('href');
          
//           if (title) {
//             const fullUrl = projectUrl.startsWith('http') ? projectUrl : `https://www.fosterandpartners.com${projectUrl}`;
            
//             projects.push({
//               title,
//               description: description || 'Architectural project by Foster + Partners',
//               client: '',
//               type: 'Architecture',
//               year: this.extractYear(description),
//               location: this.extractLocation(description),
//               features: this.extractFeatures(description),
//               images: image ? [this.ensureAbsoluteUrl(image, 'https://www.fosterandpartners.com')] : [],
//               source_url: fullUrl,
//               website: 'fosterandpartners'
//             });
//           }
//         } catch (error) {
//           console.error('Error parsing Foster + Partners project:', error);
//         }
//       });

//       console.log(`✅ Found ${projects.length} projects from Foster + Partners`);
//       return projects;
//     } catch (error) {
//       console.error('❌ Foster + Partners scraping failed:', error.message);
//       return [];
//     }
//   }

//   // HOK Scraper
//   async scrapeHOK() {
//     try {
//       console.log('🏗️ Scraping HOK...');
//       const response = await this.makeRequest('https://www.hok.com/projects');
//       const $ = cheerio.load(response.data);
      
//       const projects = [];
      
//       // HOK specific selectors
//       $('.project-item, .project-card, .portfolio-item').each((index, element) => {
//         try {
//           const title = $(element).find('.project-title, .title, h3').first().text().trim();
//           const description = $(element).find('.project-description, .excerpt, p').first().text().trim();
//           const image = $(element).find('img').attr('src');
//           const projectUrl = $(element).find('a').attr('href');
          
//           if (title) {
//             const fullUrl = projectUrl.startsWith('http') ? projectUrl : `https://www.hok.com${projectUrl}`;
            
//             projects.push({
//               title,
//               description: description || 'Architecture and engineering project by HOK',
//               client: '',
//               type: 'Architecture & Engineering',
//               year: this.extractYear(description),
//               location: this.extractLocation(description),
//               features: this.extractFeatures(description),
//               images: image ? [this.ensureAbsoluteUrl(image, 'https://www.hok.com')] : [],
//               source_url: fullUrl,
//               website: 'hok'
//             });
//           }
//         } catch (error) {
//           console.error('Error parsing HOK project:', error);
//         }
//       });

//       console.log(`✅ Found ${projects.length} projects from HOK`);
//       return projects;
//     } catch (error) {
//       console.error('❌ HOK scraping failed:', error.message);
//       return [];
//     }
//   }

//   // Helper functions
//   ensureAbsoluteUrl(url, baseUrl) {
//     if (!url) return '';
//     if (url.startsWith('http')) return url;
//     if (url.startsWith('//')) return `https:${url}`;
//     if (url.startsWith('/')) return `${baseUrl}${url}`;
//     return `${baseUrl}/${url}`;
//   }

//   extractYear(text) {
//     if (!text) return '';
//     const yearMatch = text.match(/\b(19|20)\d{2}\b/);
//     return yearMatch ? yearMatch[0] : '';
//   }

//   extractLocation(text) {
//     if (!text) return '';
//     // Common location patterns
//     const locationPatterns = [
//       /in\s+([^,.]+)/i,
//       /at\s+([^,.]+)/i,
//       /located\s+in\s+([^,.]+)/i
//     ];
    
//     for (const pattern of locationPatterns) {
//       const match = text.match(pattern);
//       if (match) return match[1].trim();
//     }
    
//     return '';
//   }

//   extractFeatures(text) {
//     if (!text) return ['Architectural Design'];
    
//     const features = [];
//     const keywords = [
//       'sustainable', 'green', 'innovation', 'design', 'engineering',
//       'construction', 'planning', 'consultancy', 'development',
//       'renovation', 'restoration', 'modern', 'contemporary'
//     ];
    
//     keywords.forEach(keyword => {
//       if (text.toLowerCase().includes(keyword)) {
//         features.push(keyword.charAt(0).toUpperCase() + keyword.slice(1));
//       }
//     });
    
//     return features.length > 0 ? features : ['Architectural Design'];
//   }

//   // Save projects to database
//   async saveProjects(projects) {
//     const savedProjects = [];
    
//     for (const projectData of projects) {
//       try {
//         // Check if project already exists
//         const existingProject = await Project.findOne({
//           source_url: projectData.source_url
//         });

//         if (!existingProject) {
//           const project = new Project(projectData);
//           await project.save();
//           savedProjects.push(project);
//           console.log(`✅ Saved project: ${project.title}`);
//         }
//       } catch (error) {
//         console.error(`❌ Failed to save project ${projectData.title}:`, error.message);
//       }
//     }

//     return savedProjects;
//   }

//   // Main scraping function
//   async scrapeAllWebsites() {
//     const startTime = Date.now();
//     const results = {
//       totalFound: 0,
//       totalSaved: 0,
//       websiteResults: []
//     };

//     console.log('🚀 Starting AEC websites scraping...');

//     for (const website of this.websites) {
//       if (!website.enabled) continue;

//       console.log(`\n🌐 Processing ${website.name}...`);
      
//       try {
//         await this.delay(2500); // Rate limiting
        
//         let projects = [];
        
//         switch (website.name) {
//           case 'populous':
//             projects = await this.scrapePopulous();
//             break;
//           case 'gensler':
//             projects = await this.scrapeGensler();
//             break;
//           case 'fosterandpartners':
//             projects = await this.scrapeFosterAndPartners();
//             break;
//           case 'hok':
//             projects = await this.scrapeHOK();
//             break;
//           // Add other scrapers similarly
//           default:
//             console.log(`⚠️ Scraper for ${website.name} not implemented yet`);
//             continue;
//         }

//         const savedProjects = await this.saveProjects(projects);
        
//         // Log results
//         await ScrapingLog.create({
//           website: website.name,
//           status: projects.length > 0 ? 'success' : 'partial',
//           projectsFound: projects.length,
//           projectsAdded: savedProjects.length,
//           duration: Date.now() - startTime
//         });

//         results.websiteResults.push({
//           website: website.name,
//           found: projects.length,
//           saved: savedProjects.length
//         });

//         results.totalFound += projects.length;
//         results.totalSaved += savedProjects.length;

//         console.log(`✅ ${website.name}: ${projects.length} found, ${savedProjects.length} saved`);

//       } catch (error) {
//         console.error(`❌ Failed to scrape ${website.name}:`, error.message);
        
//         await ScrapingLog.create({
//           website: website.name,
//           status: 'failed',
//           error: error.message,
//           duration: Date.now() - startTime
//         });

//         results.websiteResults.push({
//           website: website.name,
//           error: error.message
//         });
//       }
//     }

//     const totalDuration = Date.now() - startTime;
//     console.log(`\n🎉 Scraping completed in ${totalDuration}ms`);
//     console.log(`📊 Total: ${results.totalFound} projects found, ${results.totalSaved} new projects saved`);

//     return results;
//   }
// }

// export const aecScrapingService = new AECScrapingService();