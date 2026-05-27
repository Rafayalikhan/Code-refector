// debug_foster7.js
import puppeteer from 'puppeteer';

const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
});

const page = await browser.newPage();
await page.setViewport({ width: 1920, height: 1080 });
await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');

// Saari JSON responses capture karo
const jsonResponses = [];
page.on('response', async (response) => {
    const url = response.url();
    const contentType = response.headers()['content-type'] || '';
    if (contentType.includes('json')) {
        try {
            const text = await response.text();
            jsonResponses.push({ url, size: text.length, preview: text.substring(0, 500) });
        } catch (e) { }
    }
});

await page.goto('https://www.fosterandpartners.com/projects', {
    waitUntil: 'networkidle2',
    timeout: 60000
});

await new Promise(r => setTimeout(r, 5000));

// Virtual scroller ke andar scroll karo
console.log('Scrolling virtual scroller...');
for (let i = 0; i < 10; i++) {
    await page.evaluate(() => {
        // Virtual scroller element find karo aur uske andar scroll karo
        const scroller = document.querySelector('virtual-scroller') ||
            document.querySelector('.scrollable-content') ||
            document.querySelector('app-list');
        if (scroller) {
            scroller.scrollTop += 500;
        }
        window.scrollBy(0, 500);
    });
    await new Promise(r => setTimeout(r, 2000));
}

console.log('\n=== JSON RESPONSES CAPTURED ===');
console.log(JSON.stringify(jsonResponses, null, 2));

await browser.close();