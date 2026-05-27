// debug_pw4.js
import axios from 'axios';

const headers = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
    'Accept': 'application/json'
};

const res = await axios.get('https://perkinswill.com/wp-json/wp/v2/projects?per_page=3&page=1&_embed', { headers, timeout: 15000 });

const sample = res.data[0];

console.log('=== FULL SAMPLE ===');
console.log(JSON.stringify(sample, null, 2).substring(0, 3000));

// Featured image check
console.log('\n=== EMBEDDED DATA ===');
if (sample._embedded) {
    console.log('Embedded keys:', Object.keys(sample._embedded));
    if (sample._embedded['wp:featuredmedia']) {
        console.log('Featured media:', JSON.stringify(sample._embedded['wp:featuredmedia'][0]).substring(0, 500));
    }
    if (sample._embedded['wp:term']) {
        console.log('Terms:', JSON.stringify(sample._embedded['wp:term']).substring(0, 500));
    }
}