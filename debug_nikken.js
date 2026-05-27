// debug_nikken3.js
import puppeteer from 'puppeteer';

const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
});

const page = await browser.newPage();
await page.setViewport({ width: 1920, height: 1080 });
await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36');

// Saari requests capture karo
const allRequests = [];
page.on('response', async (response) => {
    const url = response.url();
    const contentType = response.headers()['content-type'] || '';
    
    // JSON ya interesting URLs
    if (contentType.includes('json') || 
        url.includes('.json') || 
        url.includes('/api/') ||
        url.includes('project')) {
        try {
            const text = await response.text();
            if (text.length > 30 && !url.includes('.jpg') && !url.includes('.png')) {
                allRequests.push({ 
                    url, 
                    size: text.length, 
                    preview: text.substring(0, 400) 
                });
            }
        } catch(e) {}
    }
});

await page.goto('https://www.nikken.co.jp/en/projects/office/index.html', {
    waitUntil: 'networkidle2',
    timeout: 60000
});

await new Promise(r => setTimeout(r, 8000));

// DOM structure dekho
const domInfo = await page.evaluate(() => {
    const allCards = document.querySelectorAll('li, article, [class*="item"], [class*="project"], [class*="work"]');
    const projectLinks = document.querySelectorAll('a[href*="project"]');
    
    return {
        totalCards: allCards.length,
        totalProjectLinks: projectLinks.length,
        sampleLinks: Array.from(projectLinks).slice(0, 5).map(a => ({
            href: a.href,
            text: a.textContent.trim().substring(0, 50)
        })),
        bodyPreview: document.body.innerHTML.substring(0, 1000)
    };
});

console.log('=== DOM INFO ===');
console.log(JSON.stringify(domInfo, null, 2));

console.log('\n=== API CALLS ===');
console.log(JSON.stringify(allRequests, null, 2));

await browser.close();