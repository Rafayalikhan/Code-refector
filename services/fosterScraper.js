// services/fosterScraper.js
import axios from 'axios';
import { Project } from '../Models/Project.js';

class FosterScraper {
    constructor() {
        this.apiUrl = 'https://content.fosterandpartners.com/api/projects';
        this.baseUrl = 'https://www.fosterandpartners.com';
        this.pageSize = 50; // Max ek baar mein
    }

    async fetchPage(pageIndex) {
        const response = await axios.post(this.apiUrl, {
            pageSize: this.pageSize,
            pageIndex: pageIndex,
            orderBy: 'date',
            orderDirection: 'descending'
        }, {
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json',
                'Referer': 'https://www.fosterandpartners.com/projects',
                'Origin': 'https://www.fosterandpartners.com',
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
            },
            timeout: 30000
        });
        return response.data;
    }

    async scrapeFosterProjects() {
        try {
            console.log('🏗️ Starting Foster + Partners API scraping...');

            // Pehle page fetch karo total count ke liye
            const firstPage = await this.fetchPage(1);
            const totalCount = firstPage.totalCount;
            const totalPages = Math.ceil(totalCount / this.pageSize);

            console.log(`📊 Total projects: ${totalCount}, Pages: ${totalPages}`);

            const allProjects = [];

            // Pehle page ka data add karo
            firstPage.data.forEach(p => allProjects.push(this.transformProject(p)));

            // Baaki pages fetch karo
            for (let pageIndex = 2; pageIndex <= totalPages; pageIndex++) {
                try {
                    console.log(`📄 Fetching page ${pageIndex}/${totalPages}...`);
                    const pageData = await this.fetchPage(pageIndex);
                    pageData.data.forEach(p => allProjects.push(this.transformProject(p)));

                    // Rate limiting
                    await new Promise(r => setTimeout(r, 500));
                } catch (err) {
                    console.error(`❌ Page ${pageIndex} failed:`, err.message);
                }
            }

            console.log(`✅ Total scraped: ${allProjects.length} projects`);
            return allProjects;

        } catch (error) {
            console.error('❌ Foster scraping failed:', error.message);
            return [];
        }
    }

    transformProject(p) {
        const imageUrl = p.heroImage
            ? `https://content.fosterandpartners.com/api/media/getCroppedImage?imagePath=${p.heroImage}&width=1000&height=500&crop=false`
            : '';

        const location = [p.projectLocation?.city, p.projectLocation?.country]
            .filter(Boolean)
            .join(', ');

        return {
            title: p.title || '',
            description: p.metadataKeywords || `Architecture project by Foster + Partners`,
            images: imageUrl ? [imageUrl] : [],
            client: p.client || '',
            year: p.appointmentYear || '',
            location: location,
            type: p.projectType || 'Architecture & Design',
            features: ['Architectural Design'],
            source_url: p.reference
                ? `${this.baseUrl}/projects/${p.reference}`
                : '',
            website: 'foster'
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

export const fosterScraper = new FosterScraper();


// // services/fosterScraper.js
// import puppeteer from 'puppeteer';
// import { Project } from '../Models/Project.js';

// class FosterScraper {
//     constructor() {
//         this.baseUrl = 'https://www.fosterandpartners.com';
//         this.projectsUrl = 'https://www.fosterandpartners.com/projects';
//     }

//     async initBrowser() {
//         return await puppeteer.launch({
//             headless: 'new', // Use 'new' headless Chrome
//             args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--window-size=1920x1080']
//         });
//     }

//     // Custom wait function
//     async wait(ms) {
//         return new Promise(resolve => setTimeout(resolve, ms));
//     }

//     // Main function to scrape all Foster projects
//     async scrapeFosterProjects(limit = null) {
//         let browser = null;
//         let page = null;

//         try {
//             console.log('🏗️ Starting Foster + Partners projects scraping...');

//             browser = await this.initBrowser();
//             page = await browser.newPage();

//             await page.setViewport({ width: 1920, height: 1080 });
//             await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');

//             console.log('🔗 Navigating to Foster + Partners projects page...');
//             await page.goto(this.projectsUrl, {
//                 waitUntil: 'networkidle2', // they have heavy scripts
//                 timeout: 60000
//             });

//             // After page load wait 8 seconds
//             await this.wait(8000);

//             // Scroll to load all projects (lazy loading/infinite scroll)
//             await this.scrollPage(page);

//             // Scrape projects exactly using provided selectors
//             const projects = await page.evaluate(() => {
//                 const results = [];
//                 const cards = document.querySelectorAll('div.card.h-100');

//                 cards.forEach(card => {
//                     const title = card.querySelector('h2.text-black')?.textContent?.trim() || '';
//                     if (!title) return;

//                     const image = card.querySelector('img.card-img-top')?.src || '';
//                     const url = card.closest('a')?.href || '';
//                     const locOrCat = card.querySelector('.info-container p')?.textContent?.trim() || '';

//                     results.push({
//                         title: title,
//                         images: image ? [image] : [],
//                         source_url: url,
//                         location: locOrCat, // Combining location/category since it's inside info-container p
//                         type: 'Architecture & Design',
//                         website: 'foster',
//                         description: 'Architecture and design project by Foster + Partners'
//                     });
//                 });
//                 return results;
//             });

//             console.log(`✅ Extracted ${projects.length} project cards from the grid.`);

//             // Limit projects if required
//             const finalProjects = limit ? projects.slice(0, limit) : projects;

//             console.log(`🎯 Successfully scraped ${finalProjects.length} Foster + Partners projects`);
//             return finalProjects;

//         } catch (error) {
//             console.error('❌ Foster scraping failed:', error);
//             return [];
//         } finally {
//             if (page) await page.close();
//             if (browser) await browser.close();
//         }
//     }

//     // Scroll to load all content
//     async scrollPage(page) {
//         console.log('🔄 Scrolling to load all Foster + Partners projects...');

//         let previousCardCount = 0;
//         let scrollAttempts = 0;
//         let noNewCardsCount = 0;

//         while (true) {
//             // Before scrolling get current card count
//             previousCardCount = await page.evaluate(() => document.querySelectorAll('div.card.h-100').length);

//             await page.evaluate('window.scrollTo(0, document.body.scrollHeight)');

//             // Scroll in a loop - after each scroll wait 3000ms
//             await this.wait(3000);

//             // After scroll get new count
//             const newCardCount = await page.evaluate(() => document.querySelectorAll('div.card.h-100').length);
//             scrollAttempts++;

//             // Log count after every scroll
//             console.log(`Scroll ${scrollAttempts}: ${newCardCount} cards loaded`);

//             // Only stop scrolling when count stops increasing after 3 consecutive scrolls
//             if (newCardCount === previousCardCount) {
//                 noNewCardsCount++;
//                 if (noNewCardsCount >= 3) {
//                     break;
//                 }
//             } else {
//                 noNewCardsCount = 0; // Reset consecutive counter if cards increased
//             }

//             // Safety break just in case to stop infinite loops
//             if (scrollAttempts > 150) {
//                 console.log('⚠️ Reached 150 scrolls safety limit.');
//                 break;
//             }
//         }

//         console.log(`✅ Finished scrolling Foster + Partners projects.`);
//     }

//     // Save projects to database
//     async saveProjects(projects) {
//         const savedProjects = [];
//         let skippedCount = 0;

//         for (const projectData of projects) {
//             try {
//                 // Duplicate checking
//                 const existingProject = await Project.findOne({
//                     source_url: projectData.source_url
//                 });

//                 if (!existingProject) {
//                     const project = new Project(projectData);
//                     await project.save();
//                     savedProjects.push(project);
//                     console.log(`✅ Saved: ${project.title}`);
//                 } else {
//                     console.log(`⏭️ Skipped (already exists): ${projectData.title}`);
//                     skippedCount++;
//                 }
//             } catch (error) {
//                 console.error(`❌ Failed to save "${projectData.title}":`, error.message);
//             }
//         }

//         console.log(`📊 Summary: ${savedProjects.length} saved, ${skippedCount} skipped (duplicates)`);
//         return savedProjects;
//     }
// }

// export const fosterScraper = new FosterScraper();
