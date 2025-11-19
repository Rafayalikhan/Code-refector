// services/genslerScraper.js - FIXED
import puppeteer from 'puppeteer';
import * as cheerio from 'cheerio';
import { Project } from '../Models/Project.js';

class GenslerScraper {
  constructor() {
    this.baseUrl = 'https://www.gensler.com';
    this.projectsUrl = 'https://www.gensler.com/projects/all';
  }

  async initBrowser() {
    return await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
  }

  // Custom wait function
  async wait(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // Main function to scrape all Gensler projects
  async scrapeGenslerProjects() {
    let browser = null;
    let page = null;
    
    try {
      console.log('Starting Gensler projects scraping...');
      
      browser = await this.initBrowser();
      page = await browser.newPage();
      
      await page.setViewport({ width: 1920, height: 1080 });
      await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
      
      console.log('🔗 Navigating to Gensler projects page...');
      await page.goto(this.projectsUrl, { 
        waitUntil: 'networkidle2',
        timeout: 60000 
      });

      // Wait for projects to load using custom wait
      await this.wait(5000);

      // Scroll to load all projects (lazy loading)
      await this.scrollPage(page);
      
      // Get all project links
      const projectLinks = await this.getProjectLinks(page);
      console.log(`📎 Found ${projectLinks.length} project links`);
      
      // Scrape each project
      const projects = [];
      for (let i = 0; i < Math.min(projectLinks.length, 15); i++) {
        const project = await this.scrapeSingleProject(page, projectLinks[i]);
        if (project) {
          projects.push(project);
          console.log(` ${i + 1}/${Math.min(projectLinks.length, 15)}: ${project.title}`);
        }
        await this.wait(2000); // Be respectful
      }

      console.log(` Successfully scraped ${projects.length} Gensler projects`);
      return projects;

    } catch (error) {
      console.error(' Gensler scraping failed:', error);
      return [];
    } finally {
      if (page) await page.close();
      if (browser) await browser.close();
    }
  }

  // Scroll to load all content
  async scrollPage(page) {
    console.log(' Scrolling to load all projects...');
    
    let previousHeight;
    let scrollAttempts = 0;
    
    while (scrollAttempts < 8) {
      previousHeight = await page.evaluate('document.body.scrollHeight');
      await page.evaluate('window.scrollTo(0, document.body.scrollHeight)');
      await this.wait(2000);
      
      const newHeight = await page.evaluate('document.body.scrollHeight');
      if (newHeight === previousHeight) break;
      
      scrollAttempts++;
    }
    
    console.log(` Scrolled ${scrollAttempts} times`);
  }

  // Get all project links from the page
  async getProjectLinks(page) {
    try {
      return await page.$$eval('a[href*="/projects/"]', links => {
        return links
          .map(link => ({
            href: link.href,
            text: link.textContent?.trim() || '',
            title: link.getAttribute('title') || link.textContent?.trim() || ''
          }))
          .filter(link => 
            link.href.includes('/projects/') && 
            !link.href.endsWith('/projects') &&
            link.text.length > 0 &&
            !link.text.includes('Gensler') &&
            !link.text.includes('Home')
          )
          .slice(0, 30); // Limit to 30 projects
      });
    } catch (error) {
      console.error('Error getting project links:', error);
      return [];
    }
  }

  // Scrape a single project page
  async scrapeSingleProject(page, projectLink) {
    try {
      console.log(` Scraping project: ${projectLink.text.substring(0, 50)}...`);
      
      await page.goto(projectLink.href, { 
        waitUntil: 'networkidle2',
        timeout: 30000 
      });

      await this.wait(3000);

      const content = await page.content();
      const $ = cheerio.load(content);

      // Extract project data
      const projectData = {
        title: this.extractTitle($),
        description: this.extractDescription($),
        images: this.extractImages($),
        client: this.extractClient($),
        year: this.extractYear($),
        location: this.extractLocation($),
        features: this.extractFeatures($),
        type: this.extractType($),
        source_url: projectLink.href,
        website: 'gensler'
      };

      // Validate required fields
      if (!projectData.title || projectData.title.length < 3) {
        console.log(' Invalid title, skipping project');
        return null;
      }

      console.log(` Found ${projectData.images.length} images for ${projectData.title}`);

      return projectData;

    } catch (error) {
      console.error(` Failed to scrape project: ${error.message}`);
      return null;
    }
  }

  // Extract project title
  extractTitle($) {
    // Try multiple selectors for title
    const titleSelectors = [
      'h1.hero__title',
      'h1.project-title',
      'h1.page-title',
      '.hero-title h1',
      'h1',
      '.project-header h1',
      '[data-component="ProjectHero"] h1',
      '.project-hero h1',
      'header h1'
    ];

    for (const selector of titleSelectors) {
      const title = $(selector).first().text().trim();
      if (title && title.length > 0) {
        console.log(` Title found with selector: ${selector}`);
        return title;
      }
    }

    // Fallback to meta title
    const metaTitle = $('title').text().trim();
    if (metaTitle) {
      const cleanTitle = metaTitle.replace(' | Gensler', '').replace('Gensler', '').trim();
      if (cleanTitle.length > 3) {
        console.log(` Title from meta: ${cleanTitle}`);
        return cleanTitle;
      }
    }

    console.log(' No title found');
    return '';
  }

  // Extract project description
  extractDescription($) {
    const descSelectors = [
      '.project-description',
      '.project-overview',
      '.project-intro',
      '.hero__description',
      '[data-component="ProjectDescription"]',
      '.content__body p',
      '.project-details p',
      '.project-summary',
      '.overview-text',
      'meta[name="description"]',
      'meta[property="og:description"]'
    ];

    for (const selector of descSelectors) {
      if (selector.startsWith('meta')) {
        const content = $(selector).attr('content');
        if (content && content.length > 20) {
          console.log(` Description from meta: ${content.substring(0, 50)}...`);
          return content;
        }
      } else {
        const text = $(selector).first().text().trim();
        if (text && text.length > 20) {
          console.log(` Description found: ${text.substring(0, 50)}...`);
          return text;
        }
      }
    }

    // Get first meaningful paragraph
    const paragraphs = $('p').map((i, el) => $(el).text().trim()).get();
    const meaningfulPara = paragraphs.find(p => p.length > 50 && p.length < 500);
    
    if (meaningfulPara) {
      console.log(` Description from paragraph: ${meaningfulPara.substring(0, 50)}...`);
      return meaningfulPara;
    }

    console.log(' Using default description');
    return 'Architecture and design project by Gensler';
  }

  // Extract project images
  extractImages($) {
    const images = new Set(); // Use Set to avoid duplicates
    
    // High-quality image selectors
    const imageSelectors = [
      '.project-gallery img',
      '.gallery-slider img',
      '.carousel img',
      '.slideshow img',
      '.project-images img',
      '.hero-image img',
      '.project-hero img',
      'img[src*="/projects/"]',
      '.image-gallery img',
      '.gallery img',
      '.swiper-slide img',
      '.project-photos img'
    ];

    console.log(' Looking for images...');

    // Try high-quality selectors first
    for (const selector of imageSelectors) {
      $(selector).each((i, img) => {
        if (images.size >= 8) return false; // Limit to 8 images
        
        let src = $(img).attr('src') || 
                 $(img).attr('data-src') || 
                 $(img).attr('data-lazy-src') ||
                 $(img).attr('data-original');

        if (src) {
          // Convert to absolute URL and ensure high quality
          src = this.ensureAbsoluteUrl(src, this.baseUrl);
          src = this.ensureHighQualityImage(src);
          
          if (this.isValidProjectImage(src)) {
            images.add(src);
            console.log(` Image found: ${src.substring(0, 80)}...`);
          }
        }
      });
      
      if (images.size > 0) break;
    }

    // Fallback: all images in main content
    if (images.size === 0) {
      console.log(' Trying fallback image search...');
      $('main img, .content img, article img').each((i, img) => {
        if (images.size >= 5) return false;
        
        let src = $(img).attr('src');
        if (src) {
          src = this.ensureAbsoluteUrl(src, this.baseUrl);
          if (this.isValidProjectImage(src)) {
            images.add(src);
          }
        }
      });
    }

    console.log(` Total images found: ${images.size}`);
    return Array.from(images).slice(0, 5); // Return max 5 images
  }

  // Ensure absolute URL
  ensureAbsoluteUrl(url, baseUrl) {
    if (!url) return '';
    if (url.startsWith('http')) return url;
    if (url.startsWith('//')) return `https:${url}`;
    if (url.startsWith('/')) return `${baseUrl}${url}`;
    return `${baseUrl}/${url}`;
  }

  // Try to get higher quality images
  ensureHighQualityImage(url) {
    if (!url) return url;
    
    // Replace low-quality image parameters with higher quality
    return url
      .replace(/w=\d+/, 'w=800')
      .replace(/h=\d+/, 'h=600')
      .replace(/width=\d+/, 'width=800')
      .replace(/height=\d+/, 'height=600')
      .replace(/quality=\d+/, 'quality=85')
      .replace(/q=\d+/, 'q=85');
  }

  // Validate if image is a project image (not logo/icon)
  isValidProjectImage(url) {
    if (!url) return false;
    
    const invalidPatterns = [
      'logo', 'icon', 'avatar', 'spinner', 'loading',
      'placeholder', 'blank', 'pixel', 'tracking',
      'social', 'share', 'facebook', 'twitter', 'linkedin',
      'instagram', 'youtube', 'favicon'
    ];
    
    const validExtensions = ['.jpg', '.jpeg', '.png', '.webp', '.gif'];
    const hasValidExtension = validExtensions.some(ext => 
      url.toLowerCase().includes(ext)
    );
    
    const hasInvalidPattern = invalidPatterns.some(pattern =>
      url.toLowerCase().includes(pattern)
    );
    
    const isProjectImage = url.toLowerCase().includes('project') || 
                          url.toLowerCase().includes('portfolio') ||
                          url.includes('/projects/');
    
    return hasValidExtension && !hasInvalidPattern && isProjectImage;
  }

  // Extract client information
  extractClient($) {
    const clientSelectors = [
      '.project-client',
      '.client-name',
      '[data-client]',
      '.project-meta .client',
      '.project-info .client',
      '.client-info'
    ];

    for (const selector of clientSelectors) {
      const client = $(selector).text().trim();
      if (client && client.length > 0) {
        console.log(`👤 Client: ${client}`);
        return client;
      }
    }
    return '';
  }

  // Extract project year
  extractYear($) {
    const yearSelectors = [
      '.project-year',
      '.completion-date',
      '.project-date',
      '[data-year]',
      '.project-meta .year',
      '.year-completed'
    ];

    for (const selector of yearSelectors) {
      const text = $(selector).text().trim();
      const yearMatch = text.match(/\b(20\d{2}|19\d{2})\b/);
      if (yearMatch) {
        console.log(` Year: ${yearMatch[0]}`);
        return yearMatch[0];
      }
    }

    // Look for year in content
    const content = $('body').text();
    const yearMatch = content.match(/\b(20\d{2}|19\d{2})\b/);
    const year = yearMatch ? yearMatch[0] : new Date().getFullYear().toString();
    console.log(`Year (fallback): ${year}`);
    return year;
  }

  // Extract location
  extractLocation($) {
    const locationSelectors = [
      '.project-location',
      '.location',
      '.project-address',
      '[data-location]',
      '.project-meta .location',
      '.address'
    ];

    for (const selector of locationSelectors) {
      const location = $(selector).text().trim();
      if (location && location.length > 0) {
        console.log(` Location: ${location}`);
        return location;
      }
    }
    return '';
  }

  // Extract project features
  extractFeatures($) {
    const features = [];
    const featureSelectors = [
      '.project-features',
      '.project-highlights',
      '.key-features',
      '.project-services',
      '[data-features]',
      '.features-list',
      '.services-list'
    ];

    for (const selector of featureSelectors) {
      $(selector).find('li, .feature-item, .service-item, .highlight-item').each((i, el) => {
        const feature = $(el).text().trim();
        if (feature && feature.length > 0 && feature.length < 100) {
          features.push(feature);
        }
      });
    }

    console.log(`✨ Features found: ${features.length}`);
    return features.length > 0 ? features : ['Architectural Design', 'Interior Design'];
  }

  // Extract project type
  extractType($) {
    const typeSelectors = [
      '.project-type',
      '.project-category',
      '.building-type',
      '[data-type]',
      '.project-meta .type',
      '.category'
    ];

    for (const selector of typeSelectors) {
      const type = $(selector).text().trim();
      if (type && type.length > 0) {
        console.log(` Type: ${type}`);
        return type;
      }
    }
    return 'Architecture & Design';
  }

  // Save projects to database
  async saveProjects(projects) {
    const savedProjects = [];
    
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
          console.log(`Saved: ${project.title} (${project.images.length} images)`);
        } else {
          console.log(`Already exists: ${projectData.title}`);
        }
      } catch (error) {
        console.error(` Failed to save "${projectData.title}":`, error.message);
      }
    }

    console.log(` Total saved: ${savedProjects.length} projects`);
    return savedProjects;
  }
}

export const genslerScraper = new GenslerScraper();

// // services/genslerScraper.js
// import puppeteer from 'puppeteer';
// import * as cheerio from 'cheerio';
// import { Project } from '../Models/Project.js';

// class GenslerScraper {
//   constructor() {
//     this.baseUrl = 'https://www.gensler.com';
//     this.projectsUrl = 'https://www.gensler.com/projects';
//   }

//   async initBrowser() {
//     return await puppeteer.launch({
//       headless: true,
//       args: ['--no-sandbox', '--disable-setuid-sandbox']
//     });
//   }

//   // Main function to scrape all Gensler projects
//   async scrapeGenslerProjects() {
//     let browser = null;
//     let page = null;
    
//     try {
//       console.log('🏢 Starting Gensler projects scraping...');
      
//       browser = await this.initBrowser();
//       page = await browser.newPage();
      
//       await page.setViewport({ width: 1920, height: 1080 });
//       await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
      
//       console.log('🔗 Navigating to Gensler projects page...');
//       await page.goto(this.projectsUrl, { 
//         waitUntil: 'networkidle2',
//         timeout: 60000 
//       });

//       // Wait for projects to load
//       await page.waitForTimeout(5000);

//       // Scroll to load all projects (lazy loading)
//       await this.scrollPage(page);
      
//       // Get all project links
//       const projectLinks = await this.getProjectLinks(page);
//       console.log(`📎 Found ${projectLinks.length} project links`);
      
//       // Scrape each project
//       const projects = [];
//       for (let i = 0; i < Math.min(projectLinks.length, 20); i++) {
//         const project = await this.scrapeSingleProject(page, projectLinks[i]);
//         if (project) {
//           projects.push(project);
//           console.log(`✅ ${i + 1}/${Math.min(projectLinks.length, 20)}: ${project.title}`);
//         }
//         await page.waitForTimeout(2000); // Be respectful
//       }

//       console.log(`🎯 Successfully scraped ${projects.length} Gensler projects`);
//       return projects;

//     } catch (error) {
//       console.error('❌ Gensler scraping failed:', error);
//       return [];
//     } finally {
//       if (page) await page.close();
//       if (browser) await browser.close();
//     }
//   }

//   // Scroll to load all content
//   async scrollPage(page) {
//     console.log('🔄 Scrolling to load all projects...');
    
//     let previousHeight;
//     let scrollAttempts = 0;
    
//     while (scrollAttempts < 10) {
//       previousHeight = await page.evaluate('document.body.scrollHeight');
//       await page.evaluate('window.scrollTo(0, document.body.scrollHeight)');
//       await page.waitForTimeout(2000);
      
//       const newHeight = await page.evaluate('document.body.scrollHeight');
//       if (newHeight === previousHeight) break;
      
//       scrollAttempts++;
//     }
    
//     console.log(`✅ Scrolled ${scrollAttempts} times`);
//   }

//   // Get all project links from the page
//   async getProjectLinks(page) {
//     return await page.$$eval('a[href*="/projects/"]', links => {
//       return links
//         .map(link => ({
//           href: link.href,
//           text: link.textContent?.trim() || '',
//           title: link.getAttribute('title') || link.textContent?.trim() || ''
//         }))
//         .filter(link => 
//           link.href.includes('/projects/') && 
//           !link.href.endsWith('/projects') &&
//           link.text.length > 0
//         )
//         .slice(0, 50); // Limit to 50 projects
//     });
//   }

//   // Scrape a single project page
//   async scrapeSingleProject(page, projectLink) {
//     try {
//       console.log(`🔍 Scraping project: ${projectLink.text}`);
      
//       await page.goto(projectLink.href, { 
//         waitUntil: 'networkidle2',
//         timeout: 30000 
//       });

//       await page.waitForTimeout(3000);

//       const content = await page.content();
//       const $ = cheerio.load(content);

//       // Extract project data
//       const projectData = {
//         title: this.extractTitle($),
//         description: this.extractDescription($),
//         images: this.extractImages($),
//         client: this.extractClient($),
//         year: this.extractYear($),
//         location: this.extractLocation($),
//         features: this.extractFeatures($),
//         type: this.extractType($),
//         source_url: projectLink.href,
//         website: 'gensler'
//       };

//       // Validate required fields
//       if (!projectData.title || projectData.title.length < 3) {
//         console.log('❌ Invalid title, skipping project');
//         return null;
//       }

//       return projectData;

//     } catch (error) {
//       console.error(`❌ Failed to scrape project: ${error.message}`);
//       return null;
//     }
//   }

//   // Extract project title
//   extractTitle($) {
//     // Try multiple selectors for title
//     const titleSelectors = [
//       'h1.hero__title',
//       'h1.project-title',
//       'h1.page-title',
//       '.hero-title h1',
//       'h1',
//       '.project-header h1',
//       '[data-component="ProjectHero"] h1'
//     ];

//     for (const selector of titleSelectors) {
//       const title = $(selector).first().text().trim();
//       if (title && title.length > 0) {
//         return title;
//       }
//     }

//     // Fallback to meta title
//     const metaTitle = $('title').text().trim();
//     if (metaTitle) {
//       return metaTitle.replace(' | Gensler', '').trim();
//     }

//     return '';
//   }

//   // Extract project description
//   extractDescription($) {
//     const descSelectors = [
//       '.project-description',
//       '.project-overview',
//       '.project-intro',
//       '.hero__description',
//       '[data-component="ProjectDescription"]',
//       '.content__body p',
//       '.project-details p',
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
    
//     return meaningfulPara || 'Architecture and design project by Gensler';
//   }

//   // Extract project images
//   extractImages($) {
//     const images = [];
    
//     // High-quality image selectors
//     const imageSelectors = [
//       '.project-gallery img',
//       '.gallery-slider img',
//       '.carousel img',
//       '.slideshow img',
//       '.project-images img',
//       '.hero-image img',
//       '.project-hero img',
//       'img[src*="/projects/"]',
//       '.image-gallery img'
//     ];

//     // Try high-quality selectors first
//     for (const selector of imageSelectors) {
//       $(selector).each((i, img) => {
//         if (images.length >= 10) return false; // Limit to 10 images
        
//         let src = $(img).attr('src') || $(img).attr('data-src') || $(img).attr('data-lazy-src');
        
//         if (src) {
//           // Convert to absolute URL and ensure high quality
//           src = this.ensureAbsoluteUrl(src, this.baseUrl);
//           src = this.ensureHighQualityImage(src);
          
//           if (this.isValidProjectImage(src)) {
//             images.push(src);
//           }
//         }
//       });
//     }

//     // Fallback: all images in main content
//     if (images.length === 0) {
//       $('main img, .content img').each((i, img) => {
//         if (images.length >= 5) return false;
        
//         let src = $(img).attr('src');
//         if (src) {
//           src = this.ensureAbsoluteUrl(src, this.baseUrl);
//           if (this.isValidProjectImage(src)) {
//             images.push(src);
//           }
//         }
//       });
//     }

//     return images.slice(0, 5); // Return max 5 images
//   }

//   // Ensure absolute URL
//   ensureAbsoluteUrl(url, baseUrl) {
//     if (!url) return '';
//     if (url.startsWith('http')) return url;
//     if (url.startsWith('//')) return `https:${url}`;
//     if (url.startsWith('/')) return `${baseUrl}${url}`;
//     return `${baseUrl}/${url}`;
//   }

//   // Try to get higher quality images
//   ensureHighQualityImage(url) {
//     if (!url) return url;
    
//     // Replace low-quality image parameters
//     return url
//       .replace(/w=\d+/, 'w=1200')
//       .replace(/h=\d+/, 'h=800')
//       .replace(/width=\d+/, 'width=1200')
//       .replace(/height=\d+/, 'height=800')
//       .replace(/quality=\d+/, 'quality=90');
//   }

//   // Validate if image is a project image (not logo/icon)
//   isValidProjectImage(url) {
//     if (!url) return false;
    
//     const invalidPatterns = [
//       'logo', 'icon', 'avatar', 'spinner', 'loading',
//       'placeholder', 'blank', 'pixel', 'tracking',
//       'social', 'share', 'facebook', 'twitter', 'linkedin'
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

//   // Extract client information
//   extractClient($) {
//     const clientSelectors = [
//       '.project-client',
//       '.client-name',
//       '[data-client]',
//       '.project-meta .client',
//       '.project-info .client'
//     ];

//     for (const selector of clientSelectors) {
//       const client = $(selector).text().trim();
//       if (client && client.length > 0) {
//         return client;
//       }
//     }
//     return '';
//   }

//   // Extract project year
//   extractYear($) {
//     const yearSelectors = [
//       '.project-year',
//       '.completion-date',
//       '.project-date',
//       '[data-year]',
//       '.project-meta .year'
//     ];

//     for (const selector of yearSelectors) {
//       const text = $(selector).text().trim();
//       const yearMatch = text.match(/\b(20\d{2}|19\d{2})\b/);
//       if (yearMatch) return yearMatch[0];
//     }

//     // Look for year in content
//     const content = $('body').text();
//     const yearMatch = content.match(/\b(20\d{2}|19\d{2})\b/);
//     return yearMatch ? yearMatch[0] : new Date().getFullYear().toString();
//   }

//   // Extract location
//   extractLocation($) {
//     const locationSelectors = [
//       '.project-location',
//       '.location',
//       '.project-address',
//       '[data-location]',
//       '.project-meta .location'
//     ];

//     for (const selector of locationSelectors) {
//       const location = $(selector).text().trim();
//       if (location && location.length > 0) {
//         return location;
//       }
//     }
//     return '';
//   }

//   // Extract project features
//   extractFeatures($) {
//     const features = [];
//     const featureSelectors = [
//       '.project-features',
//       '.project-highlights',
//       '.key-features',
//       '.project-services',
//       '[data-features]'
//     ];

//     for (const selector of featureSelectors) {
//       $(selector).find('li, .feature-item, .service-item').each((i, el) => {
//         const feature = $(el).text().trim();
//         if (feature && feature.length > 0) {
//           features.push(feature);
//         }
//       });
//     }

//     return features.length > 0 ? features : ['Architectural Design', 'Interior Design'];
//   }

//   // Extract project type
//   extractType($) {
//     const typeSelectors = [
//       '.project-type',
//       '.project-category',
//       '.building-type',
//       '[data-type]',
//       '.project-meta .type'
//     ];

//     for (const selector of typeSelectors) {
//       const type = $(selector).text().trim();
//       if (type && type.length > 0) {
//         return type;
//       }
//     }
//     return 'Architecture & Design';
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
//           console.log(`💾 Saved: ${project.title} (${project.images.length} images)`);
//         } else {
//           console.log(`⚠️ Already exists: ${projectData.title}`);
//         }
//       } catch (error) {
//         console.error(`❌ Failed to save "${projectData.title}":`, error.message);
//       }
//     }

//     return savedProjects;
//   }
// }

// export const genslerScraper = new GenslerScraper();