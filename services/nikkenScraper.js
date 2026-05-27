// services/nikkenScraper.js
import axios from 'axios';
import { Project } from '../Models/Project.js';

class NikkenScraper {
    constructor() {
        this.jsonUrl = 'https://www.nikken.co.jp/en/json/projects.json';
        this.baseUrl = 'https://www.nikken.co.jp';
    }

    async scrapeNikkenProjects() {
        try {
            console.log('🏗️ Starting Nikken projects scraping...');

            const response = await axios.get(this.jsonUrl, {
                headers: {
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
                    'Referer': 'https://www.nikken.co.jp/en/projects/index.html',
                    'Accept': 'application/json'
                },
                timeout: 30000
            });

            const projects = response.data.array;
            console.log(`📊 Total projects found: ${projects.length}`);

            const transformed = projects.map(p => this.transformProject(p));
            console.log(`✅ Transformed: ${transformed.length} projects`);

            return transformed;

        } catch (error) {
            console.error('❌ Nikken scraping failed:', error.message);
            return [];
        }
    }

    transformProject(p) {
        const imageUrl = p.image 
            ? `${this.baseUrl}${p.image}` 
            : '';

        const sourceUrl = p.link 
            ? `${this.baseUrl}${p.link}` 
            : '';

        return {
            title: p.hdg || '',
            description: `Architecture project by Nikken Sekkei`,
            images: imageUrl ? [imageUrl] : [],
            client: '',
            year: '',
            location: p.place || '',
            type: p.projCat ? p.projCat.join(', ') : 'Architecture & Design',
            features: p.projCat || ['Architectural Design'],
            source_url: sourceUrl,
            website: 'nikken'
        };
    }

    async saveProjects(projects) {
        const savedProjects = [];
        let skippedCount = 0;

        for (const projectData of projects) {
            try {
                if (!projectData.source_url) {
                    console.log(`⚠️ Skipping (no URL): ${projectData.title}`);
                    continue;
                }

                const existingProject = await Project.findOne({
                    source_url: projectData.source_url
                });

                if (!existingProject) {
                    const project = new Project(projectData);
                    await project.save();
                    savedProjects.push(project);
                    console.log(`✅ Saved: ${project.title}`);
                } else {
                    skippedCount++;
                    console.log(`⏭️ Skipped: ${projectData.title}`);
                }
            } catch (error) {
                console.error(`❌ Failed to save "${projectData.title}":`, error.message);
            }
        }

        console.log(`📊 Summary: ${savedProjects.length} saved, ${skippedCount} skipped`);
        return savedProjects;
    }
}

export const nikkenScraper = new NikkenScraper();