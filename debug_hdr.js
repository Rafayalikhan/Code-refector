// debug_hdr4.js
import axios from 'axios';
import * as cheerio from 'cheerio';

const headers = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
    'Accept': 'text/html'
};

const res = await axios.get('https://www.hdrinc.com/portfolio/university-tampa-dickey-science-innovation-center', { headers, timeout: 15000 });
const $ = cheerio.load(res.data);

// Title
console.log('Title h1:', $('h1').first().text().trim());
console.log('Title h2:', $('h2').first().text().trim());

// Images
const images = [];
$('img').each((i, el) => {
    const src = $(el).attr('src') || $(el).attr('data-src');
    if (src && !src.includes('logo') && !src.includes('icon') && src.includes('http')) {
        images.push(src);
    }
});
console.log('\nImages:', images.slice(0, 5));

// Location
const locationSelectors = ['.location', '.city', '[class*="location"]', '[class*="place"]'];
locationSelectors.forEach(sel => {
    const text = $(sel).first().text().trim();
    if (text) console.log(`Location (${sel}):`, text);
});

// Category/Type
const catSelectors = ['.category', '.type', '[class*="category"]', '[class*="sector"]', '[class*="market"]'];
catSelectors.forEach(sel => {
    const text = $(sel).first().text().trim();
    if (text) console.log(`Category (${sel}):`, text);
});

// Meta description
console.log('\nMeta desc:', $('meta[name="description"]').attr('content'));

// All text content preview
console.log('\nBody preview:', $('main, .main, #main, article').first().text().trim().substring(0, 500));