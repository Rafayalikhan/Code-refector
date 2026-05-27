// services/hdrScraper.js
import axios from 'axios';
import * as cheerio from 'cheerio';
import { Project } from '../Models/Project.js';

class HDRScraper {
    constructor() {
        this.baseUrl = 'https://www.hdrinc.com';
        this.headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
            'Accept': 'text/html'
        };
    }

    async getAllProjectLinks() {
        const allLinks = new Set();
        
        for (let page = 0; page <= 8; page++) {
            try {
                console.log(`📄 Fetching page ${page}...`);
                const res = await axios.get(`${this.baseUrl}/portfolio?page=${page}`, {
                    headers: this.headers, timeout: 15000
                });
                
                const links = [...res.data.matchAll(/href="(\/portfolio\/[^"]+)"/g)]
                    .map(m => m[1]);
                
                links.forEach(l => allLinks.add(l));
                console.log(`   Found ${links.length} links (total: ${allLinks.size})`);
                
                await new Promise(r => setTimeout(r, 500));
            } catch(e) {
                console.error(`❌ Page ${page} failed:`, e.message);
            }
        }
        
        return [...allLinks];
    }

    async scrapeProjectPage(url) {
        try {
            const res = await axios.get(`${this.baseUrl}${url}`, {
                headers: this.headers, timeout: 15000
            });
            const $ = cheerio.load(res.data);

            // Title
            const title = $('h1').first().text().trim();
            if (!title) return null;

            // Description
            const description = $('meta[name="description"]').attr('content') || 
                               $('meta[property="og:description"]').attr('content') || '';

            // Images - project specific ones
            const images = new Set();
            $('img').each((i, el) => {
                const src = $(el).attr('src') || $(el).attr('data-src') || '';
                if (src && 
                    src.includes('hdrinc.com') && 
                    src.includes('/files/') &&
                    !src.includes('thumbnail') &&
                    !src.includes('logo') &&
                    !src.includes('icon')) {
                    images.add(src.startsWith('http') ? src : `${this.baseUrl}${src}`);
                }
            });

            // Also get og:image
            const ogImage = $('meta[property="og:image"]').attr('content');
            if (ogImage) images.add(ogImage);

            // Location - from page content
            let location = '';
            $('[class*="location"], [class*="city"], [class*="place"]').each((i, el) => {
                const text = $(el).text().trim();
                if (text && text.length < 100 && !text.includes('Market')) {
                    location = text;
                    return false;
                }
            });

            // Category - from URL or page
            const urlParts = url.split('/');
            let type = 'Architecture & Design';
            $('[class*="market-tag"], [class*="sector"], .field--name-field-markets').each((i, el) => {
                const text = $(el).text().trim();
                if (text && text.length < 50) {
                    type = text;
                    return false;
                }
            });

            return {
                title,
                description,
                images: [...images].slice(0, 5),
                client: '',
                year: '',
                location,
                type,
                features: ['Architectural Design'],
                source_url: `${this.baseUrl}${url}`,
                website: 'hdr'
            };

        } catch(e) {
            console.error(`❌ Failed to scrape ${url}:`, e.message);
            return null;
        }
    }

    async scrapeHDRProjects() {
        try {
            console.log('🏗️ Starting HDR scraping...');

            const links = await this.getAllProjectLinks();
            console.log(`📊 Total links: ${links.length}`);

            const projects = [];
            for (let i = 0; i < links.length; i++) {
                console.log(`🔍 Scraping ${i + 1}/${links.length}: ${links[i]}`);
                const project = await this.scrapeProjectPage(links[i]);
                if (project) projects.push(project);
                await new Promise(r => setTimeout(r, 500));
            }

            console.log(`✅ Total scraped: ${projects.length}`);
            return projects;

        } catch(e) {
            console.error('❌ HDR scraping failed:', e.message);
            return [];
        }
    }

    async saveProjects(projects) {
        const savedProjects = [];
        let skippedCount = 0;

        for (const projectData of projects) {
            try {
                if (!projectData.source_url) continue;

                const existing = await Project.findOne({ source_url: projectData.source_url });

                if (!existing) {
                    const project = new Project(projectData);
                    await project.save();
                    savedProjects.push(project);
                    console.log(`✅ Saved: ${project.title}`);
                } else {
                    skippedCount++;
                    console.log(`⏭️ Skipped: ${projectData.title}`);
                }
            } catch(e) {
                console.error(`❌ Failed: "${projectData.title}":`, e.message);
            }
        }

        console.log(`📊 Summary: ${savedProjects.length} saved, ${skippedCount} skipped`);
        return savedProjects;
    }
}

export const hdrScraper = new HDRScraper();