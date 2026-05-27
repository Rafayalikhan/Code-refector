import request from 'supertest';
import app from '../app.js';
import mongoose from 'mongoose';
import redisClient from '../config/redis.js';
import { connectDB } from '../db.js';

jest.setTimeout(30000);

describe('🔐 Auth — SignIn Tests', () => {

  // Tests se pehle DB connect karo
beforeAll(async () => {
  await connectDB();
  // Rate limit keys clear karo
  const keys = await redisClient.keys('rl:*');
  if (keys.length > 0) {
    await redisClient.del(keys);
  }
});
  // Tests ke baad sab band karo
  afterAll(async () => {
  await redisClient.flushAll();
  await mongoose.connection.close();
  if (redisClient.isOpen) await redisClient.quit();
});
  // afterAll(async () => {
  //   await mongoose.connection.close();
  //   if (redisClient.isOpen) {
  //     await redisClient.quit();
  //   }
  // });

  test('✅ Valid login — 200 aana chahiye', async () => {
    const res = await request(app)
      .post('/api/user/login-user')
      .send({ email: 'mark@gmail.com', password: 'Qwerty@12345' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.token).toBeDefined();
    expect(res.body.existUser.password).toBeUndefined();
  });

  test('❌ Wrong password — 401 aana chahiye', async () => {
    const res = await request(app)
      .post('/api/user/login-user')
      .send({ email: 'mark@gmail.com', password: 'wrongpassword' });

    expect(res.status).toBe(401);
  });

  test('❌ User not found — 404 aana chahiye', async () => {
    const res = await request(app)
      .post('/api/user/login-user')
      .send({ email: 'notexist@gmail.com', password: 'Qwerty@12345' });

    expect(res.status).toBe(404);
  });

  test('❌ Empty fields — 400 aana chahiye', async () => {
    const res = await request(app)
      .post('/api/user/login-user')
      .send({});

    expect(res.status).toBe(400);
  });

});

// import request from 'supertest';
// import app from '../app.js';
// import mongoose from 'mongoose';
// import redisClient from '../config/redis.js';

// // Timeout 30s kar do
// jest.setTimeout(30000);

// describe('🔐 Auth — SignIn Tests', () => {

//   // Sab tests ke baad connections band karo
//   afterAll(async () => {
//     await mongoose.connection.close();
//     await redisClient.quit();
//   });

//   // Test 1 — Valid login
//   test('✅ Valid login — 200 aana chahiye', async () => {
//     const res = await request(app)
//       .post('/api/user/login-user')
//       .send({ email: 'mark@gmail.com', password: 'Qwerty@12345' });

//     expect(res.status).toBe(200);
//     expect(res.body.success).toBe(true);
//     expect(res.body.token).toBeDefined();
//     expect(res.body.existUser.password).toBeUndefined();
//   });

//   // Test 2 — Wrong password
//   test('❌ Wrong password — 401 aana chahiye', async () => {
//     const res = await request(app)
//       .post('/api/user/login-user')
//       .send({ email: 'mark@gmail.com', password: 'wrongpassword' });

//     expect(res.status).toBe(401);
//   });

//   // Test 3 — User not found
//   test('❌ User not found — 404 aana chahiye', async () => {
//     const res = await request(app)
//       .post('/api/user/login-user')
//       .send({ email: 'notexist@gmail.com', password: 'Qwerty@12345' });

//     expect(res.status).toBe(404);
//   });

//   // Test 4 — Empty fields
//   test('❌ Empty fields — 400 aana chahiye', async () => {
//     const res = await request(app)
//       .post('/api/user/login-user')
//       .send({});

//     expect(res.status).toBe(400);
//   });

// });