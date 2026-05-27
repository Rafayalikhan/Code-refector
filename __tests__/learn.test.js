import request from 'supertest';
import app from '../app.js';
import mongoose from 'mongoose';
import redisClient from '../config/redis.js';
import { connectDB } from '../db.js';

// 👇 Mocks
jest.mock('cloudinary', () => ({
  v2: {
    config: jest.fn(),
    uploader: {
      upload: jest.fn().mockResolvedValue({
        secure_url: 'https://fake-cloudinary.com/test-video.mp4',
        public_id: 'test-learn-123',
        resource_type: 'video'
      })
    }
  }
}));

jest.mock('multer-storage-cloudinary', () => ({
  CloudinaryStorage: jest.fn().mockImplementation(() => ({}))
}));

jest.mock('multer', () => {
  const multer = () => ({
    single: () => (req, res, next) => {
      req.file = {
        originalname: 'test-video.mp4',  // 👈 video
        mimetype: 'video/mp4',           // 👈 video mimetype
        path: '__tests__/fixtures/test-video.mp4',
        filename: 'test-video.mp4',
        size: 1234
      };
      next();
    }
  });
  multer.diskStorage = jest.fn();
  return multer;
});
jest.setTimeout(30000);

const LEARN_ID = '69f075e636dc98a27793e0f6';
let authToken;

describe('📚 Learn Tests', () => {

  beforeAll(async () => {
    await connectDB();
    await redisClient.flushAll();
    const res = await request(app)
      .post('/api/user/login-user')
      .send({ email: 'mark@gmail.com', password: 'Qwerty@12345' });
    authToken = res.body.token;
  });

  beforeEach(async () => {
    await redisClient.flushAll();
  });

  afterAll(async () => {
    await redisClient.flushAll();
    await mongoose.connection.close();
    if (redisClient.isOpen) await redisClient.quit();
  });

  // Test 1 — Get all learns
  test('✅ Get all learns — 200 aana chahiye', async () => {
    const res = await request(app)
      .get('/api/post/user-learn')
      .set('Authorization', `Bearer ${authToken}`);
    expect(res.status).toBe(200);
    expect(res.body.learns).toBeDefined();
    expect(Array.isArray(res.body.learns)).toBe(true);
    expect(res.body.totalItems).toBeDefined();
  });

  // Test 2 — Get learns without auth
  test('❌ Get learns without auth — 401 aana chahiye', async () => {
    const res = await request(app).get('/api/post/user-learn');
    expect(res.status).toBe(401);
  });

  // Test 3 — Create learn with mock file
  test('✅ Create learn (mock file) — 201 aana chahiye', async () => {
    const res = await request(app)
      .post('/api/post/create-learn')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ text: 'Test learn from unit test' });
    expect(res.status).toBe(201);
    expect(res.body.learn).toBeDefined();
    expect(res.body.message).toBe('Successfully created');
  });

  // Test 4 — Create learn without auth
  test('❌ Create learn without auth — 401 aana chahiye', async () => {
    const res = await request(app)
      .post('/api/post/create-learn')
      .send({ text: 'Test learn' });
    expect(res.status).toBe(401);
  });

  // Test 5 — Like learn
  test('✅ Like learn — 200 aana chahiye', async () => {
    const res = await request(app)
      .put(`/api/post/learns/${LEARN_ID}`)
      .set('Authorization', `Bearer ${authToken}`);
    expect(res.status).toBe(200);
    expect(res.body.learnId).toBeDefined();
    expect(res.body.likes).toBeDefined();
  });

  // Test 6 — Like learn without auth
  test('❌ Like learn without auth — 401 aana chahiye', async () => {
    const res = await request(app).put(`/api/post/learns/${LEARN_ID}`);
    expect(res.status).toBe(401);
  });

  // Test 7 — Like invalid learn
  test('❌ Like invalid learn — 404 aana chahiye', async () => {
    const res = await request(app)
      .put('/api/post/learns/000000000000000000000000')
      .set('Authorization', `Bearer ${authToken}`);
    expect(res.status).toBe(404);
  });

  // Test 8 — Comment on learn
  test('✅ Comment on learn — 200 aana chahiye', async () => {
    const res = await request(app)
      .post(`/api/post/learns/${LEARN_ID}/comment`)
      .set('Authorization', `Bearer ${authToken}`)
      .send({ text: 'Test comment on learn' });
    expect(res.status).toBe(200);
    expect(res.body.learn).toBeDefined();
  });

  // Test 9 — Comment without auth
  test('❌ Comment without auth — 401 aana chahiye', async () => {
    const res = await request(app)
      .post(`/api/post/learns/${LEARN_ID}/comment`)
      .send({ text: 'Test comment' });
    expect(res.status).toBe(401);
  });

  // Test 10 — Comment on invalid learn
  test('❌ Comment on invalid learn — 404 aana chahiye', async () => {
    const res = await request(app)
      .post('/api/post/learns/000000000000000000000000/comment')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ text: 'Test comment' });
    expect(res.status).toBe(404);
  });

  // Test 11 — Share learn
  test('✅ Share learn — 200 aana chahiye', async () => {
    const res = await request(app)
      .post(`/api/post/learns/${LEARN_ID}/share`)
      .set('Authorization', `Bearer ${authToken}`);
    expect(res.status).toBe(200);
  });

  // Test 12 — Share without auth
  test('❌ Share without auth — 401 aana chahiye', async () => {
    const res = await request(app)
      .post(`/api/post/learns/${LEARN_ID}/share`);
    expect(res.status).toBe(401);
  });

  // Test 13 — Update learn
  test('✅ Update learn — 200 aana chahiye', async () => {
    const res = await request(app)
      .put(`/api/post/update-learn/${LEARN_ID}`)
      .set('Authorization', `Bearer ${authToken}`)
      .send({ text: 'Updated learn text from unit test' });
    expect(res.status).toBe(200);
    expect(res.body.learn).toBeDefined();
    expect(res.body.message).toBe('Successfully updated');
  });

  // Test 14 — Update without auth
  test('❌ Update learn without auth — 401 aana chahiye', async () => {
    const res = await request(app)
      .put(`/api/post/update-learn/${LEARN_ID}`)
      .send({ text: 'Updated text' });
    expect(res.status).toBe(401);
  });

  // Test 15 — Update invalid learn
  test('❌ Update invalid learn — 404 aana chahiye', async () => {
    const res = await request(app)
      .put('/api/post/update-learn/000000000000000000000000')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ text: 'Updated text' });
    expect(res.status).toBe(404);
  });

  // Test 16 — Get notifications
  test('✅ Get notifications — 200 aana chahiye', async () => {
    const userId = '69d780ab57932af25d4c71e7';
    const res = await request(app)
      .get(`/api/post/notifications/${userId}`)
      .set('Authorization', `Bearer ${authToken}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.notifications)).toBe(true);
  });

});