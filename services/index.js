// routes/projectRoutes.js
import { Router } from 'express';
import { aecScrapingService } from '../services/aecScrapingService.js';
import { Project } from '../Models/Project.js';
import { ScrapingLog } from '../Models/ScrapingLog.js';
import { genslerScraper } from './genslerScraper.js';
import { fosterScraper } from './fosterScraper.js';
import { nikkenScraper } from './nikkenScraper.js';
import { hdrScraper } from './hdrScraper.js';
import { mvrdvScraper } from './mvrdvScraper.js';
import { perkinsWillScraper } from './perkinsWillScraper.js';
import { snohettaScraper } from './snohettaScraper.js';
import puppeteer from 'puppeteer';
const router = Router();

// Manual scraping trigger



router.post('/scrape-snohetta', async (req, res) => {
    try {
        console.log('🏢 Starting Snøhetta scraping...');
        const projects = await snohettaScraper.scrapeSnohettaProjects(100);
        const savedProjects = await snohettaScraper.saveProjects(projects);
        res.json({
            success: true,
            message: `Snøhetta: ${projects.length} found, ${savedProjects.length} saved`,
            data: { found: projects.length, saved: savedProjects.length }
        });
    } catch(e) {
        res.status(500).json({ success: false, error: e.message });
    }
});

router.get('/test-snohetta', async (req, res) => {
    try {
        const project = await snohettaScraper.scrapeProjectPage(
            'https://www.snohetta.com/projects/lillehammer-art-museum-and-cinema-expansion'
        );
        res.json({ success: true, sample: project });
    } catch(e) {
        res.status(500).json({ success: false, error: e.message });
    }
});

router.post('/scrape-mvrdv', async (req, res) => {
    try {
        console.log('🏢 Starting MVRDV scraping...');
        const projects = await mvrdvScraper.scrapeMVRDVProjects();
        const savedProjects = await mvrdvScraper.saveProjects(projects);
        res.json({
            success: true,
            message: `MVRDV: ${projects.length} found, ${savedProjects.length} saved`,
            data: { found: projects.length, saved: savedProjects.length }
        });
    } catch(e) {
        res.status(500).json({ success: false, error: e.message });
    }
});

router.get('/test-mvrdv', async (req, res) => {
    try {
        const project = await mvrdvScraper.scrapeProjectPage('/projects/794/tour--taxis-towers');
        res.json({ success: true, sample: project });
    } catch(e) {
        res.status(500).json({ success: false, error: e.message });
    }
});



router.post('/scrape-hdr', async (req, res) => {
    try {
        console.log('🏢 Starting HDR scraping...');
        const projects = await hdrScraper.scrapeHDRProjects();
        const savedProjects = await hdrScraper.saveProjects(projects);
        res.json({
            success: true,
            message: `HDR: ${projects.length} found, ${savedProjects.length} saved`,
            data: { found: projects.length, saved: savedProjects.length }
        });
    } catch(e) {
        res.status(500).json({ success: false, error: e.message });
    }
});

router.get('/test-hdr', async (req, res) => {
    try {
        const links = await hdrScraper.getAllProjectLinks();
        const sample = await hdrScraper.scrapeProjectPage(links[0]);
        res.json({
            success: true,
            totalLinks: links.length,
            sample
        });
    } catch(e) {
        res.status(500).json({ success: false, error: e.message });
    }
});



router.post('/scrape-perkinswill', async (req, res) => {
    try {
        console.log('🏢 Starting Perkins&Will scraping...');
        const projects = await perkinsWillScraper.scrapeProjects();
        const savedProjects = await perkinsWillScraper.saveProjects(projects);
        res.json({
            success: true,
            message: `Perkins&Will: ${projects.length} found, ${savedProjects.length} saved`,
            data: { found: projects.length, saved: savedProjects.length }
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

router.get('/test-perkinswill', async (req, res) => {
    try {
        const firstPage = await perkinsWillScraper.fetchProjects(1);
        const sample = firstPage.data.slice(0, 3).map(p => 
            perkinsWillScraper.transformProject(p, [])
        );
        res.json({
            success: true,
            total: firstPage.totalCount,
            totalPages: firstPage.totalPages,
            sample
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

router.post('/scrape-nikken', async (req, res) => {
    try {
        console.log('🏢 Starting Nikken-specific scraping...');
        const projects = await nikkenScraper.scrapeNikkenProjects();
        const savedProjects = await nikkenScraper.saveProjects(projects);
        res.json({
            success: true,
            message: `Nikken scraping completed: ${projects.length} found, ${savedProjects.length} saved`,
            data: {
                found: projects.length,
                saved: savedProjects.length
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

router.get('/test-nikken', async (req, res) => {
    try {
        const projects = await nikkenScraper.scrapeNikkenProjects();
        res.json({
            success: true,
            count: projects.length,
            sample: projects.slice(0, 3)
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});




// Add this to your API routes
router.post('/scrape-gensler', async (req, res) => {
  try {
    console.log('🏢 Starting Gensler-specific scraping...');

    const projects = await genslerScraper.scrapeGenslerProjects();
    const savedProjects = await genslerScraper.saveProjects(projects);

    res.json({
      success: true,
      message: `Gensler scraping completed: ${projects.length} found, ${savedProjects.length} saved`,
      data: {
        found: projects.length,
        saved: savedProjects.length,
        projects: savedProjects.map(p => ({
          title: p.title,
          images: p.images.length,
          description: p.description.substring(0, 100) + '...',
          url: p.source_url
        }))
      }
    });
  } catch (error) {
    console.error('❌ Gensler scraping failed:', error);
    res.status(500).json({
      success: false,
      message: 'Gensler scraping failed',
      error: error.message
    });
  }
});


// ADDED: Foster routes
router.post('/scrape-foster', async (req, res) => {
  try {
    console.log('🏢 Starting Foster-specific scraping...');

    const projects = await fosterScraper.scrapeFosterProjects();
    const savedProjects = await fosterScraper.saveProjects(projects);

    res.json({
      success: true,
      message: `Foster scraping completed: ${projects.length} found, ${savedProjects.length} saved`,
      data: {
        found: projects.length,
        saved: savedProjects.length,
        projects: savedProjects.map(p => ({
          title: p.title,
          images: p.images.length,
          description: p.description.substring(0, 100) + '...',
          url: p.source_url
        }))
      }
    });
  } catch (error) {
    console.error('❌ Foster scraping failed:', error);
    res.status(500).json({
      success: false,
      message: 'Foster scraping failed',
      error: error.message
    });
  }
});


router.get('/debug-gensler', async (req, res) => {
  let browser;
  try {


    browser = await puppeteer.launch({
      headless: 'new',
      protocolTimeout: 180000,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });

    const page = await browser.newPage();
    await page.setViewport({ width: 1920, height: 1080 });

    console.log('Loading page...');
    await page.goto('https://www.gensler.com/projects/all', {
      waitUntil: 'domcontentloaded',
      timeout: 60000
    });

    await page.waitForSelector('.filter__item', { timeout: 30000 });

    // Get page info
    const pageInfo = await page.evaluate(() => {
      const items = document.querySelectorAll('.filter__item');

      // Get first 3 items detailed info
      const samples = [];
      items.forEach((item, index) => {
        if (index < 3) {
          const titleEl = item.querySelector('.filter__item__main-link');
          const descEl = item.querySelector('.filter__item__summary');
          const imgEl = item.querySelector('img');

          samples.push({
            title: titleEl ? titleEl.textContent.trim() : 'NO TITLE',
            titleHref: titleEl ? titleEl.href : 'NO HREF',
            description: descEl ? descEl.textContent.trim().substring(0, 100) : 'NO DESC',
            imageSrc: imgEl ? imgEl.src : 'NO IMAGE',
            imageDataSrc: imgEl ? imgEl.getAttribute('data-src') : 'NO DATA-SRC',
            html: item.outerHTML.substring(0, 500) // First 500 chars
          });
        }
      });

      return {
        totalItems: items.length,
        samples: samples,
        bodyClasses: document.body.className,
        url: window.location.href
      };
    });

    await browser.close();

    res.json({
      success: true,
      pageInfo
    });

  } catch (error) {
    if (browser) await browser.close();
    res.status(500).json({
      success: false,
      error: error.message,
      stack: error.stack
    });
  }
});



router.get('/test-gensler', async (req, res) => {
  try {
    const projects = await aecScrapingService.scrapeGensler();

    res.json({
      success: true,
      count: projects.length,
      projects: projects.slice(0, 5), // First 5 for preview
      sample: projects[0] // Detailed view of one project
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

router.get('/test-foster', async (req, res) => {
  try {
    const projects = await fosterScraper.scrapeFosterProjects(5);

    res.json({
      success: true,
      count: projects.length,
      projects: projects.slice(0, 5), // First 5 for preview
      sample: projects[0] // Detailed view of one project
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

router.get('/debug-foster', async (req, res) => {
  let browser;
  try {
    browser = await puppeteer.launch({
      headless: 'new',
      protocolTimeout: 180000,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });

    const page = await browser.newPage();
    await page.setViewport({ width: 1920, height: 1080 });

    console.log('Loading Foster page...');
    await page.goto('https://www.fosterandpartners.com/projects', {
      waitUntil: 'domcontentloaded',
      timeout: 60000
    });

    await new Promise(r => setTimeout(r, 5000));

    // Get page info
    const pageInfo = await page.evaluate(() => {
      const items = document.querySelectorAll('a');
      const filtered = Array.from(items).filter(a => a.href.includes('/projects/') && !a.href.endsWith('/projects'));

      const possibleCards = [];
      document.querySelectorAll('[class*="card"], [class*="project"], [class*="item"]').forEach(el => {
        if (el.getBoundingClientRect().height > 50 && el.getBoundingClientRect().width > 50) {
          const titleEl = el.querySelector('h1, h2, h3, h4, [class*="title"], [class*="name"]');
          possibleCards.push({
            tag: el.tagName,
            className: el.className,
            hasTitle: titleEl !== null,
            titleText: titleEl ? titleEl.textContent.trim() : null,
            html: el.outerHTML.substring(0, 400) // First 400 chars
          });
        }
      });

      return {
        totalLinks: filtered.length,
        linksSamples: filtered.slice(0, 3).map(a => a.href),
        possibleCards: possibleCards.slice(0, 3),
        url: window.location.href
      };
    });

    await browser.close();

    res.json({
      success: true,
      pageInfo
    });

  } catch (error) {
    if (browser) await browser.close();
    res.status(500).json({
      success: false,
      error: error.message,
      stack: error.stack
    });
  }
});


// Debug route for Populous
// Debug route for Populous - Check portfolio links
router.get('/debug-populous', async (req, res) => {
  let browser;
  try {


    browser = await puppeteer.launch({
      headless: 'new',
      protocolTimeout: 180000,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });

    const page = await browser.newPage();
    await page.setViewport({ width: 1920, height: 1080 });

    console.log('Loading Populous portfolio page...');
    await page.goto('https://populous.com/portfolio', {
      waitUntil: 'domcontentloaded',
      timeout: 60000
    });

    await new Promise(resolve => setTimeout(resolve, 3000));

    // Get all project links
    const pageInfo = await page.evaluate(() => {
      const links = [];
      const projectLinks = document.querySelectorAll('a[href*="/preview/"], a[href*="/project/"]');

      projectLinks.forEach((link, index) => {
        if (index < 5) { // First 5 for sample
          links.push({
            href: link.href,
            text: link.textContent.trim().substring(0, 50),
            classes: link.className
          });
        }
      });

      return {
        totalLinks: document.querySelectorAll('a[href*="/preview/"]').length,
        sampleLinks: links,
        url: window.location.href,
        bodyHTML: document.body.innerHTML.substring(0, 1000)
      };
    });

    // Now visit first project page
    if (pageInfo.sampleLinks.length > 0) {
      const firstProjectUrl = pageInfo.sampleLinks[0].href;
      console.log(`Visiting first project: ${firstProjectUrl}`);

      await page.goto(firstProjectUrl, {
        waitUntil: 'domcontentloaded',
        timeout: 30000
      });

      await new Promise(resolve => setTimeout(resolve, 2000));

      const projectDetails = await page.evaluate(() => {
        const titleEl = document.querySelector('.c-showcase-preview_title, h1');
        const descEl = document.querySelector('.c-showcase-preview_intro, .description');
        const imgEl = document.querySelector('.c-image_img, img[src*="populous"]');

        // Extract title
        let title = '';
        if (titleEl) {
          const spans = titleEl.querySelectorAll('span');
          title = spans.length > 0
            ? Array.from(spans).map(s => s.textContent.trim()).join(' ')
            : titleEl.textContent.trim();
        }

        // Extract description
        let desc = '';
        if (descEl) {
          const spans = descEl.querySelectorAll('span');
          desc = spans.length > 0
            ? Array.from(spans).map(s => s.textContent.trim()).join(' ')
            : descEl.textContent.trim();
        }

        return {
          title: title || 'NOT FOUND',
          description: desc.substring(0, 200) || 'NOT FOUND',
          imageSrc: imgEl ? imgEl.src : 'NOT FOUND',
          titleHTML: titleEl ? titleEl.outerHTML.substring(0, 300) : 'NOT FOUND',
          descHTML: descEl ? descEl.outerHTML.substring(0, 300) : 'NOT FOUND'
        };
      });

      pageInfo.firstProjectDetails = projectDetails;
    }

    await browser.close();

    res.json({
      success: true,
      pageInfo
    });

  } catch (error) {
    if (browser) await browser.close();
    res.status(500).json({
      success: false,
      error: error.message,
      stack: error.stack
    });
  }
});

// Enhanced debug route to find description selector
router.get('/debug-populous-detail/:slug?', async (req, res) => {
  let browser;
  try {

    const slug = req.params.slug || 'sunshine-coast-airport';
    const url = `https://populous.com/preview/${slug}`;

    browser = await puppeteer.launch({
      headless: 'new',
      protocolTimeout: 180000,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });

    const page = await browser.newPage();
    await page.setViewport({ width: 1920, height: 1080 });

    console.log(`Loading project page: ${url}`);
    await page.goto(url, {
      waitUntil: 'domcontentloaded',
      timeout: 60000
    });

    await new Promise(resolve => setTimeout(resolve, 3000));

    // Extract all possible text elements
    const pageContent = await page.evaluate(() => {
      // Get title
      const titleEl = document.querySelector('.c-showcase-preview_title, .c-media-hero-layout_title, .c-hero-title, h1');
      let title = '';
      if (titleEl) {
        const spans = titleEl.querySelectorAll('span');
        title = spans.length > 0
          ? Array.from(spans).map(s => s.textContent.trim()).join(' ')
          : titleEl.textContent.trim();
      }

      // Get ALL paragraph elements and their classes
      const allParagraphs = document.querySelectorAll('p');
      const paragraphs = Array.from(allParagraphs).map((p, index) => ({
        index,
        classes: p.className,
        text: p.textContent.trim().substring(0, 150),
        hasSpans: p.querySelectorAll('span').length
      })).filter(p => p.text.length > 20);

      // Get image
      const imgEl = document.querySelector('img[src*="populous.com/uploads"]');

      // Find all elements with 'intro' or 'description' in class
      const introElements = document.querySelectorAll('[class*="intro"], [class*="description"]');
      const intros = Array.from(introElements).map(el => ({
        tag: el.tagName,
        classes: el.className,
        text: el.textContent.trim().substring(0, 150)
      }));

      return {
        url: window.location.href,
        title,
        imageSrc: imgEl ? imgEl.src : 'NOT FOUND',
        allParagraphs: paragraphs.slice(0, 5), // First 5 paragraphs
        introElements: intros,
        allClasses: Array.from(document.querySelectorAll('[class]'))
          .map(el => el.className)
          .filter(cls => cls.includes('intro') || cls.includes('description'))
          .slice(0, 10)
      };
    });

    await browser.close();

    res.json({
      success: true,
      pageContent
    });

  } catch (error) {
    if (browser) await browser.close();
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});


router.post('/scrape', async (req, res) => {
  try {
    console.log('🚀 Manual scraping triggered via API');

    const results = await aecScrapingService.scrapeAllWebsites();

    res.json({
      success: true,
      message: 'Scraping completed successfully',
      data: results
    });
  } catch (error) {
    console.error('❌ Manual scraping failed:', error);
    res.status(500).json({
      success: false,
      message: 'Scraping failed',
      error: error.message
    });
  }
});

// Get all projects
// Backend route - agent/projects with pagination
// router.get('/projects', auth, async (req, res) => {
//   try {
//     const page = parseInt(req.query.page) || 1;
//     const limit = parseInt(req.query.limit) || 12;
//     const skip = (page - 1) * limit;

//     const projects = await Project.find({ status: 'active' })
//       .sort({ createdAt: -1 })
//       .skip(skip)
//       .limit(limit);

//     const totalProjects = await Project.countDocuments({ status: 'active' });

//     res.status(200).json({
//       success: true,
//       data: {
//         projects,
//         pagination: {
//           currentPage: page,
//           totalPages: Math.ceil(totalProjects / limit),
//           totalProjects,
//           hasNextPage: page < Math.ceil(totalProjects / limit),
//           hasPrevPage: page > 1
//         }
//       }
//     });
//   } catch (error) {
//     console.error('Error fetching projects:', error);
//     res.status(500).json({ 
//       success: false,
//       message: 'Error fetching projects' 
//     });
//   }
// });

router.get('/projects/mixed', async (req, res) => {
  try {
    const { page = 1, limit = 12, type } = req.query;
    const skip = (page - 1) * limit;

    let typeQuery = { status: 'active' };
    if (type) typeQuery.type = type;

    // Saare unique websites lo
    const websites = await Project.distinct('website', typeQuery);

    // Har website se ek project lo per "slot"
    const perWebsite = Math.ceil(parseInt(limit) / websites.length);

    // Har website se projects lo with offset based on page
    const websiteProjects = await Promise.all(
      websites.map(async (website) => {
        const projects = await Project.find({ ...typeQuery, website })
          .sort({ lastScraped: -1 })
          .skip(skip)
          .limit(perWebsite)
          .lean()
          .populate('author', 'firstName lastName profilePicture')
          .populate({
            path: 'comments.commentAuthor',
            select: 'firstName lastName profilePicture userId',
          });
        return projects;
      })
    );

    // Interleave karo — ek ek karke mix karo
    const mixed = [];
    const maxLen = Math.max(...websiteProjects.map(p => p.length));
    
    for (let i = 0; i < maxLen; i++) {
      for (const websiteArr of websiteProjects) {
        if (websiteArr[i]) mixed.push(websiteArr[i]);
      }
    }

    // Limit apply karo
    const finalProjects = mixed.slice(0, parseInt(limit));

    // Total count for pagination
    const totalCounts = await Promise.all(
      websites.map(website => 
        Project.countDocuments({ ...typeQuery, website })
      )
    );
    const maxWebsiteTotal = Math.max(...totalCounts);
    const total = maxWebsiteTotal * websites.length;

    res.json({
      success: true,
      data: {
        projects: finalProjects,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(maxWebsiteTotal / perWebsite)
        }
      }
    });

  } catch (error) {
    console.error('❌ Error fetching mixed projects:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch mixed projects',
      error: error.message
    });
  }
});

router.get('/projects', async (req, res) => {
  try {
    const { page = 1, limit = 20, website, type } = req.query;
    const skip = (page - 1) * limit;

    let query = { status: 'active' };
    if (website) query.website = website;
    if (type) query.type = type;  // YE ADD KARO

    const projects = await Project.find(query)
      .sort({ lastScraped: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .lean()
      .populate('author', 'firstName lastName profilePicture')
      .populate({
        path: 'comments.commentAuthor',
        select: 'firstName lastName profilePicture userId',
      })
      .exec();

    const total = await Project.countDocuments(query);

    res.json({
      success: true,
      data: {
        projects,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch projects', error: error.message });
  }
});
// router.get('/projects', async (req, res) => {
//   try {
//     const { page = 1, limit = 20, website } = req.query;
//     const skip = (page - 1) * limit;

//     let query = { status: 'active' };
//     if (website) {
//       query.website = website;
//     }

//     const projects = await Project.find(query)
//       .sort({ lastScraped: -1 })
//       .skip(skip)
//       .limit(parseInt(limit))
//       .lean()
//       .populate('author', 'firstName lastName profilePicture')
//       .populate({
//         path: 'comments.commentAuthor',  // Populate comment authors
//         select: 'firstName lastName profilePicture userId',  // Select necessary fields from Profile
//       }) // Dynamically fetch author details
//       .exec();


//     const total = await Project.countDocuments(query);

//     res.json({
//       success: true,
//       data: {
//         projects,
//         pagination: {
//           page: parseInt(page),
//           limit: parseInt(limit),
//           total,
//           pages: Math.ceil(total / limit)
//         }
//       }
//     });
//   } catch (error) {
//     console.error('❌ Error fetching projects:', error);
//     res.status(500).json({
//       success: false,
//       message: 'Failed to fetch projects',
//       error: error.message
//     });
//   }
// });

// Get scraping logs
router.get('/logs', async (req, res) => {
  try {
    const { page = 1, limit = 50 } = req.query;
    const skip = (page - 1) * limit;

    const logs = await ScrapingLog.find()
      .sort({ timestamp: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .lean();

    const total = await ScrapingLog.countDocuments();

    res.json({
      success: true,
      data: {
        logs,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error('❌ Error fetching logs:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch logs',
      error: error.message
    });
  }
});

// Get scraping statistics
router.get('/stats', async (req, res) => {
  try {
    const totalProjects = await Project.countDocuments();
    const projectsByWebsite = await Project.aggregate([
      {
        $group: {
          _id: '$website',
          count: { $sum: 1 }
        }
      }
    ]);

    const recentLogs = await ScrapingLog.find()
      .sort({ timestamp: -1 })
      .limit(10)
      .lean();

    res.json({
      success: true,
      data: {
        totalProjects,
        projectsByWebsite,
        recentActivity: recentLogs
      }
    });
  } catch (error) {
    console.error('❌ Error fetching stats:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch statistics',
      error: error.message
    });
  }
});

export default router;