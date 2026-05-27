// debug_mvrdv4.js
import axios from 'axios';
import * as cheerio from 'cheerio';

const headers = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
    'Accept': 'text/html'
};

const res = await axios.get('https://www.mvrdv.com/projects/794/tour--taxis-towers', { headers, timeout: 15000 });
const $ = cheerio.load(res.data);

// Title
console.log('H1:', $('h1').first().text().trim());

// Meta
console.log('Meta desc:', $('meta[name="description"]').attr('content'));
console.log('OG image:', $('meta[property="og:image"]').attr('content'));

// Images
const images = [];
$('img').each((i, el) => {
    const src = $(el).attr('src') || $(el).attr('data-src') || '';
    if (src && src.includes('mvrdv') && !src.includes('logo') && !src.includes('icon')) {
        images.push(src);
    }
});
console.log('\nImages:', images.slice(0, 5));

// Location & Year
$('[class*="location"], [class*="city"], [class*="year"], [class*="date"], [class*="detail"], [class*="info"], [class*="meta"]').each((i, el) => {
    const text = $(el).text().trim().substring(0, 100);
    if (text) console.log(`Meta field (${$(el).attr('class')?.substring(0,30)}):`, text);
});

// Body content
console.log('\nBody:', $('main').text().trim().substring(0, 500));