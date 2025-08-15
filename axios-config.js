import axios from 'axios';
import http from 'http';
import https from 'https';

// Create a custom agent for better connection handling
const httpAgent = new http.Agent({ keepAlive: true });
const httpsAgent = new https.Agent({ keepAlive: true });

const axiosInstance = axios.create({
  httpAgent,
  httpsAgent,
  // Force Node.js adapter
  adapter: (config) => {
    return new Promise((resolve, reject) => {
      const transport = config.url.startsWith('https:') ? https : http;
      
      const req = transport.request(config.url, {
        method: config.method,
        headers: config.headers,
        agent: config.url.startsWith('https:') ? httpsAgent : httpAgent
      }, (res) => {
        let data = [];
        
        res.on('data', chunk => data.push(chunk));
        res.on('end', () => {
          resolve({
            data: Buffer.concat(data).toString(),
            status: res.statusCode,
            statusText: res.statusMessage,
            headers: res.headers,
            config
          });
        });
      });

      req.on('error', reject);
      if (config.data) req.write(config.data);
      req.end();
    });
  }
});

export default axiosInstance;