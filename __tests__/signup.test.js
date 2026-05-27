import request from 'supertest';
import app from '../app.js';
import mongoose from 'mongoose';
import redisClient from '../config/redis.js';
import { connectDB } from '../db.js';
import { User } from '../Models/userModel.js';
import { Profile } from '../Models/userprofile.js';

jest.setTimeout(30000);

const testEmail = `testuser_${Date.now()}@gmail.com`;

describe('📝 Signup Tests', () => {

  beforeAll(async () => {
    await connectDB();
  });

  // 👇 Har test se pehle rate limit clear karo
  beforeEach(async () => {
    const keys = await redisClient.keys('rl:*');
    if (keys.length > 0) await redisClient.del(keys);
  });

  afterAll(async () => {
  await User.deleteOne({ email: testEmail });
  await Profile.deleteOne({ firstName: 'Test' });
  await redisClient.flushAll();
  await mongoose.connection.close();
  if (redisClient.isOpen) await redisClient.quit();
});
//   afterAll(async () => {
//     await User.deleteOne({ email: testEmail });
//     await Profile.deleteOne({ firstName: 'Test' });
//     await mongoose.connection.close();
//     if (redisClient.isOpen) await redisClient.quit();
//   });

  test('✅ Valid signup — 201 aana chahiye', async () => {
    const res = await request(app)
      .post('/api/user/register-user')
      .send({ firstName: 'Test', lastName: 'User', email: testEmail, password: 'Test@12345' });
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.email).toBe(testEmail);
    expect(res.body.user.password).toBeUndefined();
  });

  test('❌ Duplicate email — 400 aana chahiye', async () => {
    const res = await request(app)
      .post('/api/user/register-user')
      .send({ firstName: 'Test', lastName: 'User', email: testEmail, password: 'Test@12345' });
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('User already exists with this email');
  });

  test('❌ Invalid email — 400 aana chahiye', async () => {
    const res = await request(app)
      .post('/api/user/register-user')
      .send({ firstName: 'Test', lastName: 'User', email: 'notanemail', password: 'Test@12345' });
    expect(res.status).toBe(400);
  });

  test('❌ Short password — 400 aana chahiye', async () => {
    const res = await request(app)
      .post('/api/user/register-user')
      .send({ firstName: 'Test', lastName: 'User', email: `short_${Date.now()}@gmail.com`, password: '123' });
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Password must be at least 6 characters long');
  });

  test('❌ Missing fields — 400 ya 500 aana chahiye', async () => {
    const res = await request(app)
      .post('/api/user/register-user')
      .send({ email: `missing_${Date.now()}@gmail.com` });
    expect([400, 500]).toContain(res.status);
  });

});