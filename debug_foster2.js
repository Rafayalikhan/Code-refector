// debug_foster9.js
import puppeteer from 'puppeteer';

const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
});

const page = await browser.newPage();
await page.setViewport({ width: 1920, height: 1080 });
await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36');

// Saari project API calls ka FULL URL capture karo
const projectApiCalls = [];
page.on('request', (request) => {
    const url = request.url();
    if (url.includes('content.fosterandpartners.com/api/projects')) {
        projectApiCalls.push({
            url: url,
            method: request.method(),
            headers: request.headers(),
            postData: request.postData()
        });
    }
});

await page.goto('https://www.fosterandpartners.com/projects', {
    waitUntil: 'networkidle2',
    timeout: 60000
});

await new Promise(r => setTimeout(r, 5000));

// Scroll karo taake pagination trigger ho
for (let i = 0; i < 5; i++) {
    await page.evaluate(() => {
        const scroller = document.querySelector('.scrollable-content');
        if (scroller) scroller.scrollTop += 800;
        window.scrollBy(0, 800);
    });
    await new Promise(r => setTimeout(r, 2000));
}

console.log('=== EXACT API CALLS ===');
projectApiCalls.forEach((call, i) => {
    console.log(`\nCall ${i + 1}:`);
    console.log('URL:', call.url);
    console.log('Method:', call.method);
    console.log('PostData:', call.postData);
});

await browser.close();