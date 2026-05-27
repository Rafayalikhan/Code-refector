// debug_snohetta3.js
import puppeteer from 'puppeteer';

const browser = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--disable-setuid-sandbox'] });
const page = await browser.newPage();
await page.setViewport({ width: 1920, height: 1080 });
await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36');

await page.goto('https://www.snohetta.com/projects', {
    waitUntil: 'networkidle2',
    timeout: 60000
});

await new Promise(r => setTimeout(r, 5000));

// Scroll karke saare projects load karo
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

// Saare links extract karo
const allLinks = await page.evaluate(() => {
    const links = document.querySelectorAll('a[href*="/projects/"]');
    return [...new Set(Array.from(links)
        .map(a => a.href)
        .filter(h => h !== 'https://www.snohetta.com/projects' && !h.endsWith('/projects'))
    )];
});

console.log(`\n✅ Total links: ${allLinks.length}`);
console.log('Sample:', allLinks.slice(0, 10));

// Ek project detail check karo
const detailInfo = await page.evaluate(() => {
    const firstCard = document.querySelector('a[href*="/projects/"]:not([href$="/projects"])');
    if (!firstCard) return null;
    return {
        html: firstCard.outerHTML.substring(0, 500),
        imgSrc: firstCard.querySelector('img')?.src
    };
});
console.log('\nCard structure:', JSON.stringify(detailInfo, null, 2));

await browser.close();