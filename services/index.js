// routes/projectRoutes.js
import { Router } from 'express';
import { aecScrapingService } from '../services/aecScrapingService.js';
import { Project } from '../Models/Project.js';
import { ScrapingLog } from '../Models/ScrapingLog.js';
import { genslerScraper } from './genslerScraper.js';
import puppeteer from 'puppeteer';
const router = Router();

// Manual scraping trigger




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
router.get('/projects', async (req, res) => {
  try {
    const { page = 1, limit = 20, website } = req.query;
    const skip = (page - 1) * limit;

    let query = { status: 'active' };
    if (website) {
      query.website = website;
    }

    const projects = await Project.find(query)
      .sort({ lastScraped: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .lean()
      .populate('author', 'firstName lastName profilePicture') 
      .populate({
        path: 'comments.commentAuthor',  // Populate comment authors
        select: 'firstName lastName profilePicture userId',  // Select necessary fields from Profile
      }) // Dynamically fetch author details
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
    console.error('❌ Error fetching projects:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch projects',
      error: error.message
    });
  }
});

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