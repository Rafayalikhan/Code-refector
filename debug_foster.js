// debug_foster.js - project root mein banao
import puppeteer from 'puppeteer';

const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
});

const page = await browser.newPage();
await page.setViewport({ width: 1920, height: 1080 });
await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');

await page.goto('https://www.fosterandpartners.com/projects', {
    waitUntil: 'networkidle2',
    timeout: 60000
});

await new Promise(r => setTimeout(r, 8000));

// Check karo card ka parent structure
const debug = await page.evaluate(() => {
    const card = document.querySelector('div.card.h-100');
    if (!card) return { error: 'No card found' };

    // 10 levels upar tak dekho
    let el = card;
    const parents = [];
    for (let i = 0; i < 10; i++) {
        el = el.parentElement;
        if (!el) break;
        parents.push({
            level: i + 1,
            tag: el.tagName,
            href: el.href || null,
            className: el.className?.substring(0, 80)
        });
    }

    // Page scroll height
    const scrollHeight = document.body.scrollHeight;
    const windowHeight = window.innerHeight;

    // Total cards
    const totalCards = document.querySelectorAll('div.card.h-100').length;

    // Check for pagination elements
    const pagination = [];
    document.querySelectorAll('button, [class*="paginat"], [class*="load"], [class*="more"]').forEach(el => {
        pagination.push({
            tag: el.tagName,
            text: el.textContent?.trim()?.substring(0, 50),
            className: el.className?.substring(0, 80)
        });
    });

    return {
        totalCards,
        scrollHeight,
        windowHeight,
        cardParents: parents,
        paginationElements: pagination.slice(0, 10)
    };
});

console.log(JSON.stringify(debug, null, 2));
await browser.close();