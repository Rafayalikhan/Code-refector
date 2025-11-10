// routes/projectRoutes.js
import { Router } from 'express';
import { aecScrapingService } from '../services/aecScrapingService.js';
import { Project } from '../Models/Project.js';
import { ScrapingLog } from '../Models/ScrapingLog.js';
import { genslerScraper } from './genslerScraper.js';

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
      .lean();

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