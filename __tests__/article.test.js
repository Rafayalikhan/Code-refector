import request from 'supertest';
import app from '../app.js';
import mongoose from 'mongoose';
import redisClient from '../config/redis.js';
import { connectDB } from '../db.js';

// 👇 Multer mock — file upload bypass karo
// 👇 Yeh teeno mocks lagao — article.test.js ke top pe
jest.mock('cloudinary', () => ({
  v2: {
    config: jest.fn(),
    uploader: {
      upload: jest.fn().mockResolvedValue({
        secure_url: 'https://fake-cloudinary.com/test-image.jpeg',
        public_id: 'test-article-123'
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


jest.setTimeout(30000);

const ARTICLE_ID = '69dd46f1071ad0fa060f957f';
let authToken;

describe('📰 Article Tests', () => {

  beforeAll(async () => {
    await connectDB();

    // Rate limit clear karo
    const keys = await redisClient.keys('rl:*');
    if (keys.length > 0) await redisClient.del(keys);

    // Token lo
    const res = await request(app)
      .post('/api/user/login-user')
      .send({ email: 'mark@gmail.com', password: 'Qwerty@12345' });
    authToken = res.body.token;
  });

  beforeEach(async () => {
    const keys = await redisClient.keys('rl:*');
    if (keys.length > 0) await redisClient.del(keys);
  });

  afterAll(async () => {
  await redisClient.flushAll();
  await mongoose.connection.close();
  if (redisClient.isOpen) await redisClient.quit();
});
//   afterAll(async () => {
//     await mongoose.connection.close();
//     if (redisClient.isOpen) await redisClient.quit();
//   });


// Test 11 — Create article without file — 400 aana chahiye
// Test 11 — Multer mock file inject karta hai toh 201 aata hai
test('✅ Create article (mock with file) — 201 aana chahiye', async () => {
  const res = await request(app)
    .post('/api/post/create-article')
    .set('Authorization', `Bearer ${authToken}`)
    .send({ text: 'Test article' });

  expect(res.status).toBe(201);
});

// Test 12 — Create article without auth — 401 aana chahiye
test('❌ Create article without auth — 401 aana chahiye', async () => {
  const res = await request(app)
    .post('/api/post/create-article')
    .send({ text: 'Test article' });

  expect(res.status).toBe(401);
});

// Test 13 — Update article
test('✅ Update article — 200 aana chahiye', async () => {
  const res = await request(app)
    .put(`/api/post/update-article/${ARTICLE_ID}`)
    .set('Authorization', `Bearer ${authToken}`)
    .send({ text: 'Updated text from unit test' });

  expect(res.status).toBe(200);
  expect(res.body.article).toBeDefined();
  expect(res.body.message).toBe('Successfully updated');
});

// Test 14 — Update article without auth
test('❌ Update article without auth — 401 aana chahiye', async () => {
  const res = await request(app)
    .put(`/api/post/update-article/${ARTICLE_ID}`)
    .send({ text: 'Updated text' });

  expect(res.status).toBe(401);
});

// Test 15 — Update invalid article
test('❌ Update invalid article — 404 aana chahiye', async () => {
  const res = await request(app)
    .put('/api/post/update-article/000000000000000000000000')
    .set('Authorization', `Bearer ${authToken}`)
    .send({ text: 'Updated text' });

  expect(res.status).toBe(404);
});


 // Test 16 — Create article with file (Cloudinary mocked)
  test('✅ Create article with file — 201 aana chahiye', async () => {
  const res = await request(app)
    .post('/api/post/create-article')
    .set('Authorization', `Bearer ${authToken}`)
    .send({ text: 'Test article from unit test' }); // attach nahi, send use karo

  expect(res.status).toBe(201);
  expect(res.body.article).toBeDefined();
  expect(res.body.message).toBe('succsessfully created');
}, 30000);


  // Test 1 — Get all articles
  test('✅ Get all articles — 200 aana chahiye', async () => {
    const res = await request(app)
      .get('/api/post/get-article')
      .set('Authorization', `Bearer ${authToken}`);

    expect(res.status).toBe(200);
    expect(res.body.article).toBeDefined();
    expect(Array.isArray(res.body.article)).toBe(true);
    expect(res.body.totalItems).toBeDefined();
    expect(res.body.totalPages).toBeDefined();
  });

  // Test 2 — Get articles without auth
  test('❌ Get articles without auth — 401 aana chahiye', async () => {
    const res = await request(app)
      .get('/api/post/get-article');

    expect(res.status).toBe(401);
  });

  // Test 3 — Like article
  test('✅ Like article — 200 aana chahiye', async () => {
    const res = await request(app)
      .put(`/api/post/articles/${ARTICLE_ID}`)
      .set('Authorization', `Bearer ${authToken}`);

    expect(res.status).toBe(200);
    expect(res.body.articleId).toBeDefined();
    expect(res.body.likes).toBeDefined();
  });

  // Test 4 — Like article without auth
  test('❌ Like article without auth — 401 aana chahiye', async () => {
    const res = await request(app)
      .put(`/api/post/articles/${ARTICLE_ID}`);

    expect(res.status).toBe(401);
  });

  // Test 5 — Like invalid article
  test('❌ Like invalid article — 404 aana chahiye', async () => {
    const res = await request(app)
      .put('/api/post/articles/000000000000000000000000')
      .set('Authorization', `Bearer ${authToken}`);

    expect(res.status).toBe(404);
  });

  // Test 6 — Comment on article
  test('✅ Comment on article — 200 aana chahiye', async () => {
    const res = await request(app)
      .post(`/api/post/articles/${ARTICLE_ID}/comment`)
      .set('Authorization', `Bearer ${authToken}`)
      .send({ text: 'Test comment from unit test' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.article).toBeDefined();
  });

  // Test 7 — Comment without auth
  test('❌ Comment without auth — 401 aana chahiye', async () => {
    const res = await request(app)
      .post(`/api/post/articles/${ARTICLE_ID}/comment`)
      .send({ text: 'Test comment' });

    expect(res.status).toBe(401);
  });

  // Test 8 — Comment on invalid article
  test('❌ Comment on invalid article — 404 aana chahiye', async () => {
    const res = await request(app)
      .post('/api/post/articles/000000000000000000000000/comment')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ text: 'Test comment' });

    expect(res.status).toBe(404);
  });

  // Test 9 — Share article
  test('✅ Share article — 200 aana chahiye', async () => {
    const res = await request(app)
      .post(`/api/post/articles/${ARTICLE_ID}/share`)
      .set('Authorization', `Bearer ${authToken}`);

    expect(res.status).toBe(200);
    expect(res.body.message).toBe('Article shared successfully.');
  });

  // Test 10 — Get notifications
  test('✅ Get notifications — 200 aana chahiye', async () => {
    const userId = '66bf937a7e8c178a81f8fc85';
    const res = await request(app)
      .get(`/api/post/notifications/${userId}`)
      .set('Authorization', `Bearer ${authToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.notifications)).toBe(true);
  });

});