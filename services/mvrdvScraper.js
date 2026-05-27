// services/mvrdvScraper.js
import axios from 'axios';
import * as cheerio from 'cheerio';
import { Project } from '../Models/Project.js';

class MVRDVScraper {
    constructor() {
        this.baseUrl = 'https://www.mvrdv.com';
        this.headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
            'Accept': 'text/html'
        };
    }

    async getAllProjectLinks() {
        const allLinks = new Set();
        let page = 1;
        let emptyPages = 0;

        while (emptyPages < 2 && page <= 50) {
            try {
                console.log(`📄 Fetching page ${page}...`);
                const res = await axios.get(`${this.baseUrl}/projects?page=${page}`, {
                    headers: this.headers, timeout: 15000
                });

                const links = [...res.data.matchAll(/href="(\/projects\/\d+\/[^"]+)"/g)]
                    .map(m => m[1]);
                const newLinks = links.filter(l => !allLinks.has(l));
                links.forEach(l => allLinks.add(l));

                console.log(`   ${links.length} links, ${newLinks.length} new (total: ${allLinks.size})`);

                if (newLinks.length === 0) emptyPages++;
                else emptyPages = 0;

                page++;
                await new Promise(r => setTimeout(r, 500));
            } catch(e) {
                console.error(`Page ${page} error:`, e.message);
                break;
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

            // Title from og:title
            const title = $('meta[property="og:title"]').attr('content') ||
                          $('h1').first().text().trim() || '';
            if (!title) return null;

            // Description
            const description = $('meta[name="description"]').attr('content') ||
                                $('meta[property="og:description"]').attr('content') || '';

            // Images from api.mvrdv.com
            const images = new Set();
            const ogImage = $('meta[property="og:image"]').attr('content');
            if (ogImage) images.add(ogImage.replace('https:https://', 'https://'));

            $('img').each((i, el) => {
                const src = $(el).attr('src') || '';
                if (src && src.includes('api.mvrdv.com/media/uploads/project') && !src.includes('logo')) {
                    const cleanSrc = src.startsWith('//') ? `https:${src}` : src;
                    images.add(cleanSrc);
                }
            });

            // Location, Year, Type from tech-specs__list
            let location = '', year = '', type = '';
            const specsText = $('.tech-specs__list').text() || '';

            const locationMatch = specsText.match(/Location([^\n]+?)(?=Year|Surface|Client|Programme|$)/s);
            if (locationMatch) location = locationMatch[1].trim();

            const yearMatch = specsText.match(/Year\s*(\d{4})/);
            if (yearMatch) year = yearMatch[1];

            const programmeMatch = specsText.match(/Programmes?\s*([^\n]+?)(?=Surface|Client|Location|Year|$)/s);
            if (programmeMatch) type = programmeMatch[1].trim().replace(/,\s*/g, ', ');

            // Client
            const clientMatch = specsText.match(/Client\s*([^\n]+?)(?=Surface|Location|Year|Programme|$)/s);
            const client = clientMatch ? clientMatch[1].trim() : '';

            return {
                title: title.replace(' - MVRDV', '').trim(),
                description,
                images: [...images].slice(0, 5),
                client,
                year,
                location,
                type: type || 'Architecture & Design',
                features: type ? type.split(',').map(t => t.trim()) : ['Architectural Design'],
                source_url: `${this.baseUrl}${url}`,
                website: 'mvrdv'
            };

        } catch(e) {
            console.error(`❌ Failed: ${url}:`, e.message);
            return null;
        }
    }

    async scrapeMVRDVProjects() {
        try {
            console.log('🏗️ Starting MVRDV scraping...');

            const links = await this.getAllProjectLinks();
            console.log(`📊 Total links: ${links.length}`);

            const projects = [];
            for (let i = 0; i < links.length; i++) {
                console.log(`🔍 ${i + 1}/${links.length}: ${links[i]}`);
                const project = await this.scrapeProjectPage(links[i]);
                if (project) projects.push(project);
                await new Promise(r => setTimeout(r, 400));
            }

            console.log(`✅ Total scraped: ${projects.length}`);
            return projects;

        } catch(e) {
            console.error('❌ MVRDV scraping failed:', e.message);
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

export const mvrdvScraper = new MVRDVScraper();