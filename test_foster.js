import puppeteer from 'puppeteer';

async function test() {
    const browser = await puppeteer.launch({
        headless: 'new',
        args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    const page = await browser.newPage();
    await page.setViewport({ width: 1920, height: 1080 });

    await page.goto('https://www.fosterandpartners.com/projects', {
        waitUntil: 'domcontentloaded',
        timeout: 30000
    });

    await new Promise(r => setTimeout(r, 5000));

    const structure = await page.evaluate(() => {
        const selectors = {};
        const items = document.querySelectorAll('a, div.project');

        const projects = [];
        document.querySelectorAll('a').forEach(a => {
            if (a.href.includes('/projects/') && !a.href.endsWith('/projects')) {
                projects.push({
                    href: a.href,
                    text: a.textContent.trim().substring(0, 50),
                    className: a.className,
                    html: a.outerHTML.substring(0, 300)
                });
            }
        });

        const possibleCards = [];
        document.querySelectorAll('[class*="card"], [class*="project"], [class*="item"]').forEach(el => {
            if (el.getBoundingClientRect().height > 50 && el.getBoundingClientRect().width > 50) {
                const titleEl = el.querySelector('h1, h2, h3, h4, [class*="title"], [class*="name"]');
                possibleCards.push({
                    tag: el.tagName,
                    className: el.className,
                    hasTitle: titleEl !== null,
                    titleText: titleEl ? titleEl.textContent.trim() : null,
                    html: el.outerHTML.substring(0, 400)
                });
            }
        });

        return {
            projectsLinks: projects.slice(0, 10),
            possibleCards: possibleCards.slice(0, 10),
        };
    });

    console.log(JSON.stringify(structure, null, 2));
    await browser.close();
}

test();
