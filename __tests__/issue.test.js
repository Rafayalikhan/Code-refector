import request from 'supertest';
import app from '../app.js';
import mongoose from 'mongoose';
import redisClient from '../config/redis.js';
import { connectDB } from '../db.js';


// 👇 Email service mock — real emails nahi jayenge
jest.mock('../utils/emailService.js', () => ({
  sendIssueNotificationEmail: jest.fn().mockResolvedValue({
    success: true,
    message: 'Emails sent successfully (mocked)'
  })
}));

// 👇 Mocks — sabse upar
jest.mock('cloudinary', () => ({
  v2: {
    config: jest.fn(),
    uploader: {
      upload: jest.fn().mockResolvedValue({
        secure_url: 'https://fake-cloudinary.com/test-image.jpeg',
        public_id: 'test-issue-123'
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

const ISSUE_ID = '69e75b3d1077f72832ed04e5';
let authToken;
let testCommentId;

describe('🐛 Issue Tests', () => {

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

  // Test 1 — Get all issues
  test('✅ Get all issues — 200 aana chahiye', async () => {
    const res = await request(app)
      .get('/api/post/issues')
      .set('Authorization', `Bearer ${authToken}`);
    expect(res.status).toBe(200);
    expect(res.body.issue).toBeDefined();
    expect(Array.isArray(res.body.issue)).toBe(true);
    expect(res.body.totalItems).toBeDefined();
  });

  // Test 2 — Get issues without auth
  test('❌ Get issues without auth — 401 aana chahiye', async () => {
    const res = await request(app).get('/api/post/issues');
    expect(res.status).toBe(401);
  });

  // Test 3 — Create issue with mock file
  test('✅ Create issue (mock file) — 201 aana chahiye', async () => {
    const res = await request(app)
      .post('/api/post/create-issue')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ text: 'Test issue from unit test' });
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.issue).toBeDefined();
  });

  // Test 4 — Create issue without auth
  test('❌ Create issue without auth — 401 aana chahiye', async () => {
    const res = await request(app)
      .post('/api/post/create-issue')
      .send({ text: 'Test issue' });
    expect(res.status).toBe(401);
  });

  // Test 5 — Like issue
  test('✅ Like issue — 200 aana chahiye', async () => {
    const res = await request(app)
      .put(`/api/post/issues/${ISSUE_ID}`)
      .set('Authorization', `Bearer ${authToken}`);
    expect(res.status).toBe(200);
    expect(res.body.issueId).toBeDefined();
    expect(res.body.likes).toBeDefined();
  });

  // Test 6 — Like issue without auth
  test('❌ Like issue without auth — 401 aana chahiye', async () => {
    const res = await request(app).put(`/api/post/issues/${ISSUE_ID}`);
    expect(res.status).toBe(401);
  });

  // Test 7 — Like invalid issue
  test('❌ Like invalid issue — 404 aana chahiye', async () => {
    const res = await request(app)
      .put('/api/post/issues/000000000000000000000000')
      .set('Authorization', `Bearer ${authToken}`);
    expect(res.status).toBe(404);
  });

  // Test 8 — Comment on issue
  test('✅ Comment on issue — 200 aana chahiye', async () => {
    const res = await request(app)
      .post(`/api/post/issues/${ISSUE_ID}/comment`)
      .set('Authorization', `Bearer ${authToken}`)
      .send({ text: 'Test comment on issue' });
    expect(res.status).toBe(200);
    expect(res.body.message).toBe('Comment added successfully.');
    expect(res.body.issue).toBeDefined();
    testCommentId = res.body.issue.comments[0]?._id;
  });

  // Test 9 — Comment without auth
  test('❌ Comment without auth — 401 aana chahiye', async () => {
    const res = await request(app)
      .post(`/api/post/issues/${ISSUE_ID}/comment`)
      .send({ text: 'Test comment' });
    expect(res.status).toBe(401);
  });

  // Test 10 — Share issue
  test('✅ Share issue — 200 aana chahiye', async () => {
    const res = await request(app)
      .post(`/api/post/issues/${ISSUE_ID}/share`)
      .set('Authorization', `Bearer ${authToken}`);
    expect(res.status).toBe(200);
    expect(res.body.message).toBe('Issue shared successfully.');
  });

  // Test 11 — Share without auth
  test('❌ Share without auth — 401 aana chahiye', async () => {
    const res = await request(app)
      .post(`/api/post/issues/${ISSUE_ID}/share`);
    expect(res.status).toBe(401);
  });

  // Test 12 — Update issue
  test('✅ Update issue — 200 aana chahiye', async () => {
    const res = await request(app)
      .put(`/api/post/update-issue/${ISSUE_ID}`)
      .set('Authorization', `Bearer ${authToken}`)
      .send({ text: 'Updated issue text from unit test' });
    expect(res.status).toBe(200);
    expect(res.body.issue).toBeDefined();
    expect(res.body.message).toBe('Successfully updated');
  });

  // Test 13 — Update without auth
  test('❌ Update issue without auth — 401 aana chahiye', async () => {
    const res = await request(app)
      .put(`/api/post/update-issue/${ISSUE_ID}`)
      .send({ text: 'Updated text' });
    expect(res.status).toBe(401);
  });

  // Test 14 — Update invalid issue
  test('❌ Update invalid issue — 404 aana chahiye', async () => {
    const res = await request(app)
      .put('/api/post/update-issue/000000000000000000000000')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ text: 'Updated text' });
    expect(res.status).toBe(404);

});



// Test 15 — Comment on invalid issue
test('❌ Comment on invalid issue — 404 aana chahiye', async () => {
  const res = await request(app)
    .post('/api/post/issues/000000000000000000000000/comment')
    .set('Authorization', `Bearer ${authToken}`)
    .send({ text: 'Test comment' });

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




// import request from 'supertest';
// import app from '../app.js';
// import mongoose from 'mongoose';
// import redisClient from '../config/redis.js';
// import { connectDB } from '../db.js';

// jest.setTimeout(30000);

// const ISSUE_ID = '69e75b3d1077f72832ed04e5';
// let authToken;
// let testCommentId;

// describe('🐛 Issue Tests', () => {

//   beforeAll(async () => {
//     await connectDB();
//     await redisClient.flushAll();

//     const res = await request(app)
//       .post('/api/user/login-user')
//       .send({ email: 'mark@gmail.com', password: 'Qwerty@12345' });
//     authToken = res.body.token;
//   });

//   beforeEach(async () => {
//     await redisClient.flushAll();
//   });

//   afterAll(async () => {
//     await redisClient.flushAll();
//     await mongoose.connection.close();
//     if (redisClient.isOpen) await redisClient.quit();
//   });

//   // Test 1 — Get all issues
//   test('✅ Get all issues — 200 aana chahiye', async () => {
//     const res = await request(app)
//       .get('/api/post/issues')
//       .set('Authorization', `Bearer ${authToken}`);

//     expect(res.status).toBe(200);
//     expect(res.body.issue).toBeDefined();
//     expect(Array.isArray(res.body.issue)).toBe(true);
//     expect(res.body.totalItems).toBeDefined();
//   });

//   // Test 2 — Get issues without auth
//   test('❌ Get issues without auth — 401 aana chahiye', async () => {
//     const res = await request(app)
//       .get('/api/post/issues');

//     expect(res.status).toBe(401);
//   });

//   // Test 3 — Create issue without file
//   test('❌ Create issue without file — 400 aana chahiye', async () => {
//     const res = await request(app)
//       .post('/api/post/create-issue')
//       .set('Authorization', `Bearer ${authToken}`)
//       .send({ text: 'Test issue' });

//     expect(res.status).toBe(400);
//     expect(res.body.message).toBe('Invalid file data');
//   });

//   // Test 4 — Create issue without auth
//   test('❌ Create issue without auth — 401 aana chahiye', async () => {
//     const res = await request(app)
//       .post('/api/post/create-issue')
//       .send({ text: 'Test issue' });

//     expect(res.status).toBe(401);
//   });

//   // Test 5 — Like issue
//   test('✅ Like issue — 200 aana chahiye', async () => {
//     const res = await request(app)
//       .put(`/api/post/issues/${ISSUE_ID}`)
//       .set('Authorization', `Bearer ${authToken}`);

//     expect(res.status).toBe(200);
//     expect(res.body.issueId).toBeDefined();
//     expect(res.body.likes).toBeDefined();
//   });

//   // Test 6 — Like issue without auth
//   test('❌ Like issue without auth — 401 aana chahiye', async () => {
//     const res = await request(app)
//       .put(`/api/post/issues/${ISSUE_ID}`);

//     expect(res.status).toBe(401);
//   });

//   // Test 7 — Like invalid issue
//   test('❌ Like invalid issue — 404 aana chahiye', async () => {
//     const res = await request(app)
//       .put('/api/post/issues/000000000000000000000000')
//       .set('Authorization', `Bearer ${authToken}`);

//     expect(res.status).toBe(404);
//   });

//   // Test 8 — Comment on issue
//   test('✅ Comment on issue — 200 aana chahiye', async () => {
//     const res = await request(app)
//       .post(`/api/post/issues/${ISSUE_ID}/comment`)
//       .set('Authorization', `Bearer ${authToken}`)
//       .send({ text: 'Test comment on issue' });

//     expect(res.status).toBe(200);
//     expect(res.body.message).toBe('Comment added successfully.');
//     expect(res.body.issue).toBeDefined();

//     // Comment ID save karo baad ke tests ke liye
//     testCommentId = res.body.issue.comments[0]?._id;
//   });

//   // Test 9 — Comment without auth
//   test('❌ Comment without auth — 401 aana chahiye', async () => {
//     const res = await request(app)
//       .post(`/api/post/issues/${ISSUE_ID}/comment`)
//       .send({ text: 'Test comment' });

//     expect(res.status).toBe(401);
//   });

//   // Test 10 — Share issue
//   test('✅ Share issue — 200 aana chahiye', async () => {
//     const res = await request(app)
//       .post(`/api/post/issues/${ISSUE_ID}/share`)
//       .set('Authorization', `Bearer ${authToken}`);

//     expect(res.status).toBe(200);
//     expect(res.body.message).toBe('Issue shared successfully.');
//   });

//   // Test 11 — Share without auth
//   test('❌ Share without auth — 401 aana chahiye', async () => {
//     const res = await request(app)
//       .post(`/api/post/issues/${ISSUE_ID}/share`);

//     expect(res.status).toBe(401);
//   });

//   // Test 12 — Update issue
//   test('✅ Update issue — 200 aana chahiye', async () => {
//     const res = await request(app)
//       .put(`/api/post/update-issue/${ISSUE_ID}`)
//       .set('Authorization', `Bearer ${authToken}`)
//       .send({ text: 'Updated issue text from unit test' });

//     expect(res.status).toBe(200);
//     expect(res.body.issue).toBeDefined();
//     expect(res.body.message).toBe('Successfully updated');
//   });

//   // Test 13 — Update without auth
//   test('❌ Update issue without auth — 401 aana chahiye', async () => {
//     const res = await request(app)
//       .put(`/api/post/update-issue/${ISSUE_ID}`)
//       .send({ text: 'Updated text' });

//     expect(res.status).toBe(401);
//   });

//   // Test 14 — Update invalid issue
//   test('❌ Update invalid issue — 404 aana chahiye', async () => {
//     const res = await request(app)
//       .put('/api/post/update-issue/000000000000000000000000')
//       .set('Authorization', `Bearer ${authToken}`)
//       .send({ text: 'Updated text' });

//     expect(res.status).toBe(404);
//   });

// });