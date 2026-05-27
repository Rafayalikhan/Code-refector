import request from 'supertest';
import app from '../app.js';
import mongoose from 'mongoose';
import redisClient from '../config/redis.js';
import { connectDB } from '../db.js';

jest.setTimeout(120000);

describe('🚦 Rate Limiting Tests', () => {

//   beforeAll(async () => {
//     await connectDB();  // 👈 missing tha
//     const keys = await redisClient.keys('rl:*');
//     if (keys.length > 0) await redisClient.del(keys);
//   });
beforeAll(async () => {
  await connectDB();
  // Sab keys flush karo — clean slate
  await redisClient.flushAll();
});

  afterAll(async () => {
    const keys = await redisClient.keys('rl:*');
    if (keys.length > 0) await redisClient.del(keys);
    await mongoose.connection.close();
    if (redisClient.isOpen) await redisClient.quit();
  });

  test('🚫 Login — 11th attempt pe 429 aana chahiye', async () => {
  // Sab rate limit keys clear karo
  const keys = await redisClient.keys('rl:*');
  if (keys.length > 0) await redisClient.del(keys);

  await redisClient.del('token:mark@gmail.com');
  await redisClient.del('user:mark@gmail.com');

  const payload = { email: 'mark@gmail.com', password: 'WrongPassword@999' };
  let got429 = false;

  for (let i = 0; i < 15; i++) {
    const res = await request(app)
      .post('/api/user/login-user')
      .send(payload);

    console.log(`Attempt ${i + 1}: ${res.status}`);

    if (res.status === 429) {
      got429 = true;
      break;
    }
  }

  expect(got429).toBe(true);
}, 120000);

// test('🚫 Login — 11th attempt pe 429 aana chahiye', async () => {
//   const payload = { email: 'mark@gmail.com', password: 'WrongPassword@999' };

//   await redisClient.del('token:mark@gmail.com');
//   await redisClient.del('user:mark@gmail.com');

//   let lastResponse;
//   let got429 = false;

//   for (let i = 0; i < 15; i++) {
//     lastResponse = await request(app)
//       .post('/api/user/login-user')
//       .send(payload);
    
//     if (lastResponse.status === 429) {
//       got429 = true;
//       break;
//     }
//   }

//   expect(got429).toBe(true);
// }, 120000);
  test('🚫 Register — 6th attempt pe 429 aana chahiye', async () => {
    const payload = { 
      email: 'ratelimit_register@gmail.com', 
      password: 'Test@12345',
      firstName: 'Test',
      lastName: 'User'
    };
    let lastResponse;
    for (let i = 0; i < 6; i++) {
      lastResponse = await request(app)
        .post('/api/user/register-user')
        .send(payload);
    }
    expect(lastResponse.status).toBe(429);
  }, 120000);

  test('✅ Rate limit headers aane chahiye', async () => {
    const res = await request(app)
      .post('/api/user/login-user')
      .send({ email: 'header_test@gmail.com', password: 'wrongpassword' });
    expect(res.headers['ratelimit-limit']).toBeDefined();
    expect(res.headers['ratelimit-remaining']).toBeDefined();
  });

});