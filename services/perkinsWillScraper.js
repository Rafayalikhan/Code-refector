// services/perkinsWillScraper.js
import axios from 'axios';
import { Project } from '../Models/Project.js';

class PerkinsWillScraper {
    constructor() {
        this.apiUrl = 'https://perkinswill.com/wp-json/wp/v2/projects';
        this.mediaUrl = 'https://perkinswill.com/wp-json/wp/v2/media';
        this.pageSize = 100;
    }

    async fetchProjects(page) {
        const res = await axios.get(this.apiUrl, {
            params: {
                per_page: this.pageSize,
                page: page,
                _embed: true
            },
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
                'Accept': 'application/json'
            },
            timeout: 30000
        });
        return {
            data: res.data,
            totalPages: parseInt(res.headers['x-wp-totalpages'] || 1),
            totalCount: parseInt(res.headers['x-wp-total'] || 0)
        };
    }

    async fetchProjectImage(projectId) {
        try {
            const res = await axios.get(this.mediaUrl, {
                params: { parent: projectId, per_page: 5 },
                headers: {
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
                    'Accept': 'application/json'
                },
                timeout: 10000
            });
            return res.data
                .map(m => m.source_url)
                .filter(Boolean);
        } catch(e) {
            return [];
        }
    }

    transformProject(p, images = []) {
        // Category from wp:term
        const terms = p._embedded?.['wp:term'] || [];
        const practiceAreas = terms[0]?.map(t => t.name).filter(Boolean) || [];

        return {
            title: p.title?.rendered || '',
            description: `Architecture project by Perkins&Will`,
            images: images,
            client: '',
            year: p.date ? new Date(p.date).getFullYear().toString() : '',
            location: '',
            type: practiceAreas.join(', ') || 'Architecture & Design',
            features: practiceAreas.length > 0 ? practiceAreas : ['Architectural Design'],
            source_url: p.link || '',
            website: 'perkinswill'
        };
    }

    async scrapeProjects() {
        try {
            console.log('🏗️ Starting Perkins&Will scraping...');

            // Pehla page fetch karo
            const firstPage = await this.fetchProjects(1);
            const totalPages = 1; 
            const totalCount = firstPage.totalCount;

            console.log(`📊 Total: ${totalCount} projects, ${totalPages} pages`);

            const allRawProjects = [...firstPage.data];

            // Baaki pages fetch karo
            for (let page = 2; page <= totalPages; page++) {
                console.log(`📄 Fetching page ${page}/${totalPages}...`);
                const pageData = await this.fetchProjects(page);
                allRawProjects.push(...pageData.data);
                await new Promise(r => setTimeout(r, 500));
            }

            console.log(`✅ Raw projects fetched: ${allRawProjects.length}`);

            // Images fetch karo har project ke liye
            const projects = [];
            for (let i = 0; i < allRawProjects.length; i++) {
                const p = allRawProjects[i];
                console.log(`🖼️ Fetching images ${i + 1}/${allRawProjects.length}: ${p.title?.rendered}`);
                
                const images = await this.fetchProjectImage(p.id);
                projects.push(this.transformProject(p, images));
                
                await new Promise(r => setTimeout(r, 300));
            }

            console.log(`✅ Total scraped: ${projects.length}`);
            return projects;

        } catch (error) {
            console.error('❌ Perkins&Will scraping failed:', error.message);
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
            } catch (error) {
                console.error(`❌ Failed: "${projectData.title}":`, error.message);
            }
        }

        console.log(`📊 Summary: ${savedProjects.length} saved, ${skippedCount} skipped`);
        return savedProjects;
    }
}

export const perkinsWillScraper = new PerkinsWillScraper();