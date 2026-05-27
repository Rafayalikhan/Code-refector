import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  scenarios: {
    normal_load: {
      executor: 'ramping-vus',
      stages: [
        { duration: '1m', target: 20 },
        { duration: '3m', target: 20 },
        { duration: '1m', target: 0  },
      ],
    },
  },
  thresholds: {
    http_req_duration: ['p(95)<2000'],
    http_req_failed:   ['rate<0.01'],
    checks:            ['rate>0.99'],
  },
};

const BASE_URL = 'http://localhost:5000/api';

export function setup() {
  const res = http.post(
    `${BASE_URL}/user/login-user`,
    JSON.stringify({ email: 'mark@gmail.com', password: 'Qwerty@12345' }),
    { headers: { 'Content-Type': 'application/json' } }
  );
  
  const token = res.json('token');
  console.log('Token:', token ? 'received' : 'MISSING');
  return { token };
}

// 👇 data parameter zaroor ho
export default function (data) {
  
  if (!data || !data.token) {
    console.error('No token available!');
    return;
  }

  const headers = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${data.token}`
  };

  const articleRes = http.get(`${BASE_URL}/post/get-article`, { headers });
  check(articleRes, { '✅ Articles 200': r => r.status === 200 });
  sleep(0.5);

  const issueRes = http.get(`${BASE_URL}/post/issues`, { headers });
  check(issueRes, { '✅ Issues 200': r => r.status === 200 });
  sleep(0.5);

  const jobRes = http.get(`${BASE_URL}/post/jobs`, { headers });
  check(jobRes, { '✅ Jobs 200': r => r.status === 200 });
  sleep(0.5);

  const profileRes = http.get(`${BASE_URL}/user/profile`, { headers });
  check(profileRes, { '✅ Profile 200': r => r.status === 200 });
  sleep(0.5);

  const learnRes = http.get(`${BASE_URL}/post/user-learn`, { headers });
  check(learnRes, { '✅ Learn 200': r => r.status === 200 });
  sleep(0.5);
}