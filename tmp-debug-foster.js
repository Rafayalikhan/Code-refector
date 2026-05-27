import puppeteer from 'puppeteer';

(async () => {
    let browser = await puppeteer.launch({ headless: 'new' });
    let page = await browser.newPage();
    await page.goto('https://www.fosterandpartners.com/projects', { waitUntil: 'domcontentloaded' });

    // wait a bit
    await new Promise(r => setTimeout(r, 5000));

    const projectLinks = await page.$$eval('a', links => {
        return links
            .map(link => ({
                href: link.href || '',
                rawHref: link.getAttribute('href') || ''
            }))
            .filter(link =>
                link.href.includes('/projects/') &&
                (!link.href.endsWith('/projects')) &&
                (!link.href.endsWith('/projects/'))
            );
    });

    console.log(JSON.stringify(projectLinks, null, 2));

    await browser.close();
})();
