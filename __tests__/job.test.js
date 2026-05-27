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
        secure_url: 'https://fake-cloudinary.com/test-image.jpeg',
        public_id: 'test-job-123'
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
        originalname: 'test-image.jpeg',
        mimetype: 'image/jpeg',
        path: '__tests__/fixtures/test-image.jpeg',
        filename: 'test-image.jpeg',
        size: 1234
      };
      next();
    }
  });
  multer.diskStorage = jest.fn();
  return multer;
});

jest.mock('axios');

jest.setTimeout(30000);

const JOB_ID = '69f09298ddda7c18dc03a461';  // User created job
let authToken;

describe('💼 Job Tests', () => {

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

  // Test 1 — Get all jobs
  test('✅ Get all jobs — 200 aana chahiye', async () => {
    const res = await request(app)
      .get('/api/post/jobs')
      .set('Authorization', `Bearer ${authToken}`);
    expect(res.status).toBe(200);
  });

  // Test 2 — Get jobs without auth
  test('❌ Get jobs without auth — 401 aana chahiye', async () => {
    const res = await request(app)
      .get('/api/post/jobs');
    expect(res.status).toBe(401);
  });

  // Test 3 — Search jobs
  test('✅ Search jobs — 200 aana chahiye', async () => {
    const res = await request(app)
      .get('/api/post/search-jobs')
      .set('Authorization', `Bearer ${authToken}`)
      .query({ term: 'BIM', location: 'UK' });
    expect(res.status).toBe(200);
  });

  // Test 4 — Search jobs without auth
  test('❌ Search jobs without auth — 401 aana chahiye', async () => {
    const res = await request(app)
      .get('/api/post/search-jobs')
      .query({ term: 'BIM' });
    expect(res.status).toBe(401);
  });

  // Test 5 — Create job with mock file
  test('✅ Create job (mock file) — 201 aana chahiye', async () => {
    const res = await request(app)
      .post('/api/post/create-job')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ text: 'Test job from unit test' });
    expect(res.status).toBe(201);
  });

  // Test 6 — Create job without auth
  test('❌ Create job without auth — 401 aana chahiye', async () => {
    const res = await request(app)
      .post('/api/post/create-job')
      .send({ text: 'Test job' });
    expect(res.status).toBe(401);
  });

  // Test 7 — Like job
  test('✅ Like job — 200 aana chahiye', async () => {
    const res = await request(app)
      .put(`/api/post/jobs/${JOB_ID}`)
      .set('Authorization', `Bearer ${authToken}`);
    expect(res.status).toBe(200);
    expect(res.body.likes).toBeDefined();
  });

  // Test 8 — Like job without auth
  test('❌ Like job without auth — 401 aana chahiye', async () => {
    const res = await request(app)
      .put(`/api/post/jobs/${JOB_ID}`);
    expect(res.status).toBe(401);
  });

  // Test 9 — Like invalid job
  test('❌ Like invalid job — 404 aana chahiye', async () => {
    const res = await request(app)
      .put('/api/post/jobs/000000000000000000000000')
      .set('Authorization', `Bearer ${authToken}`);
    expect(res.status).toBe(404);
  });

  // Test 10 — Comment on job
  test('✅ Comment on job — 200 aana chahiye', async () => {
    const res = await request(app)
      .post(`/api/post/jobs/${JOB_ID}/comment`)
      .set('Authorization', `Bearer ${authToken}`)
      .send({ text: 'Test comment on job' });
    expect(res.status).toBe(200);
    expect(res.body.job).toBeDefined();
  });

  // Test 11 — Comment without auth
  test('❌ Comment without auth — 401 aana chahiye', async () => {
    const res = await request(app)
      .post(`/api/post/jobs/${JOB_ID}/comment`)
      .send({ text: 'Test comment' });
    expect(res.status).toBe(401);
  });

  // Test 12 — Comment on invalid job
  test('❌ Comment on invalid job — 404 aana chahiye', async () => {
    const res = await request(app)
      .post('/api/post/jobs/000000000000000000000000/comment')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ text: 'Test comment' });
    expect(res.status).toBe(404);
  });

  // Test 13 — Share job
  test('✅ Share job — 200 aana chahiye', async () => {
    const res = await request(app)
      .post(`/api/post/jobs/${JOB_ID}/share`)
      .set('Authorization', `Bearer ${authToken}`);
    expect(res.status).toBe(200);
  });

  // Test 14 — Share without auth
  test('❌ Share without auth — 401 aana chahiye', async () => {
    const res = await request(app)
      .post(`/api/post/jobs/${JOB_ID}/share`);
    expect(res.status).toBe(401);
  });

  // Test 15 — Update job
  test('✅ Update job — 200 aana chahiye', async () => {
    const res = await request(app)
      .put(`/api/post/update-job/${JOB_ID}`)
      .set('Authorization', `Bearer ${authToken}`)
      .send({ text: 'Updated job text from unit test' });
    expect(res.status).toBe(200);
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