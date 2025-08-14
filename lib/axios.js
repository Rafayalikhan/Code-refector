import axios from 'axios';
import httpAdapter from 'axios/lib/adapters/http.js';

// Force Node.js HTTP adapter instead of fetch.js
const api = axios.create({
  adapter: httpAdapter,
});

export default api;
