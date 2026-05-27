// services/snohettaScraper.js
import puppeteer from 'puppeteer';
import axios from 'axios';
import * as cheerio from 'cheerio';
import { Project } from '../Models/Project.js';

class SnohettaScraper {
    constructor() {
        this.baseUrl = 'https://www.snohetta.com';
        this.headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
            'Accept': 'text/html'
        };
    }

    async getAllProjectLinks() {
        let browser = null;
        try {
            console.log('🔍 Loading all project links via scroll...');
            browser = await puppeteer.launch({
                headless: 'new',
                args: ['--no-sandbox', '--disable-setuid-sandbox']
            });
            const page = await browser.newPage();
            await page.setViewport({ width: 1920, height: 1080 });
            await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36');

            await page.goto(`${this.baseUrl}/projects`, {
                waitUntil: 'networkidle2', timeout: 60000
            });
            await new Promise(r => setTimeout(r, 5000));

            let previousCount = 0;
            let sameStreak = 0;

            for (let i = 0; i < 50; i++) {
                await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
                await new Promise(r => setTimeout(r, 2000));

                const currentCount = await page.evaluate(() =>
                    document.querySelectorAll('a[href*="/projects/"]').length
                );
                console.log(`Scroll ${i + 1}: ${currentCount} links`);

                if (currentCount === previousCount) {
                    sameStreak++;
                    if (sameStreak >= 4) break;
                } else {
                    sameStreak = 0;
                }
                previousCount = currentCount;
            }

            const allLinks = await page.evaluate((base) => {
                return [...new Set(
                    Array.from(document.querySelectorAll('a[href*="/projects/"]'))
                        .map(a => a.href)
                        .filter(h => h !== `${base}/projects` && !h.endsWith('/projects'))
                )];
            }, this.baseUrl);

            console.log(`✅ Total links: ${allLinks.length}`);
            return allLinks;

        } catch(e) {
            console.error('❌ Failed to get links:', e.message);
            return [];
        } finally {
            if (browser) await browser.close();
        }
    }

    async scrapeProjectPage(url) {
        try {
            const res = await axios.get(url, { headers: this.headers, timeout: 15000 });
            const $ = cheerio.load(res.data);

            // Title
            const title = $('meta[property="og:title"]').attr('content') ||
                          $('h1').first().text().trim() || '';
            if (!title) return null;

            // Description
            const description = $('meta[name="description"]').attr('content') ||
                                $('meta[property="og:description"]').attr('content') || '';

            // OG Image
            const images = new Set();
            const ogImage = $('meta[property="og:image"]').attr('content');
            if (ogImage) images.add(ogImage);

            // CDN images
            $('img').each((i, el) => {
                const src = $(el).attr('src') || $(el).attr('data-src') || '';
                if (src && src.includes('snohetta.b-cdn.net') && !src.includes('svg')) {
                    images.add(src.split('?')[0]);
                }
            });

            // Location
            let location = '';
            const locationEl = $('div:contains("Location")').next().text().trim();
            if (locationEl && locationEl.length < 100) location = locationEl;

            // Year - find 4 digit year in content
            const bodyText = $('body').text();
            const yearMatches = bodyText.match(/\b(19[5-9]\d|20[0-2]\d)\b/g) || [];
            const year = yearMatches.length > 0 ? 
                yearMatches.sort().reverse()[0] : '';

            // Type/Category
            let type = '';
            const typeEl = $('div:contains("Type"), div:contains("Category"), div:contains("Programme")')
                .next().text().trim();
            if (typeEl && typeEl.length < 100) type = typeEl;

            return {
                title: title.replace(' – Snøhetta', '').replace(' - Snøhetta', '').trim(),
                description,
                images: [...images].slice(0, 5),
                client: '',
                year,
                location,
                type: type || 'Architecture & Design',
                features: ['Architectural Design'],
                source_url: url,
                website: 'snohetta'
            };

        } catch(e) {
            console.error(`❌ Failed: ${url}:`, e.message);
            return null;
        }
    }

    async scrapeSnohettaProjects(limit = 100) {
        try {
            console.log('🏗️ Starting Snøhetta scraping...');

            const links = await this.getAllProjectLinks();
            const limitedLinks = links.slice(0, limit);
            console.log(`📊 Scraping ${limitedLinks.length} projects...`);

            const projects = [];
            for (let i = 0; i < limitedLinks.length; i++) {
                console.log(`🔍 ${i + 1}/${limitedLinks.length}: ${limitedLinks[i]}`);
                const project = await this.scrapeProjectPage(limitedLinks[i]);
                if (project) projects.push(project);
                await new Promise(r => setTimeout(r, 400));
            }

            console.log(`✅ Total scraped: ${projects.length}`);
            return projects;

        } catch(e) {
            console.error('❌ Snøhetta scraping failed:', e.message);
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

export const snohettaScraper = new SnohettaScraper();