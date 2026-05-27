import request from 'supertest';
import app from '../app.js';
import mongoose from 'mongoose';
import redisClient from '../config/redis.js';
import { connectDB } from '../db.js';
import { Profile } from '../Models/userprofile.js';

jest.setTimeout(30000);

const PROFILE_ID = '69d780ab57932af25d4c71e9';
const USER_ID = '69d780ab57932af25d4c71e7';
let authToken;

describe('👤 Profile Tests', () => {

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
    // 👇 Experience aur education clear karo — baaki tests affect na hon
    await Profile.findByIdAndUpdate(PROFILE_ID, {
      $set: { experience: [], education: [] }
    });
    await redisClient.flushAll();
    await mongoose.connection.close();
    if (redisClient.isOpen) await redisClient.quit();
  });

  test('✅ Get all profiles — 200 aana chahiye', async () => {
    const res = await request(app)
      .get('/api/user/all-profiles')
      .set('Authorization', `Bearer ${authToken}`);
    expect(res.status).toBe(200);
    expect(res.body.profiles).toBeDefined();
    expect(Array.isArray(res.body.profiles)).toBe(true);
  });

  test('❌ Get all profiles without auth — 401 aana chahiye', async () => {
    const res = await request(app)
      .get('/api/user/all-profiles');
    expect(res.status).toBe(401);
  });

  test('✅ Get own profile — 200 aana chahiye', async () => {
    const res = await request(app)
      .get('/api/user/profile')
      .set('Authorization', `Bearer ${authToken}`);
    expect(res.status).toBe(200);
    expect(res.body.userProfile).toBeDefined();
  });

  test('❌ Get own profile without auth — 401 aana chahiye', async () => {
    const res = await request(app)
      .get('/api/user/profile');
    expect(res.status).toBe(401);
  });

  test('✅ Get profile by userId — 200 aana chahiye', async () => {
    const res = await request(app)
      .get(`/api/user/profile/${USER_ID}`)
      .set('Authorization', `Bearer ${authToken}`);
    expect(res.status).toBe(200);
    expect(res.body.userProfile).toBeDefined();
    expect(res.body.userProfile.userId).toBeDefined();
  });

  test('❌ Get profile by userId without auth — 401 aana chahiye', async () => {
    const res = await request(app)
      .get(`/api/user/profile/${USER_ID}`);
    expect(res.status).toBe(401);
  });

  test('❌ Get profile by invalid userId — 404 aana chahiye', async () => {
    const res = await request(app)
      .get('/api/user/profile/000000000000000000000000')
      .set('Authorization', `Bearer ${authToken}`);
    expect(res.status).toBe(404);
  });

  test('✅ Edit profile — 200 aana chahiye', async () => {
    const res = await request(app)
      .put(`/api/user/edit-profile/${PROFILE_ID}`)
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        firstName: 'Mark',
        lastName: 'Allen',
        designation: 'BIM Manager',
        company: 'Test Company',
        location: 'London, UK',
        experience: [{
          title: 'BIM Manager',
          position: 'Senior BIM Manager',
          company: 'Test Co',
          startDate: '2020-01-01',
          endDate: '2023-01-01'
        }],
        education: [{
          degree: 'BSc Architecture',
          institution: 'Test University',
          startDate: '2015-01-01',
          endDate: '2019-01-01'
        }]
      });
    expect(res.status).toBe(200);
    expect(res.body.userProfile).toBeDefined();
    expect(res.body.message).toBe('User profile updated');
  });

  test('❌ Edit profile without auth — 401 aana chahiye', async () => {
    const res = await request(app)
      .put(`/api/user/edit-profile/${PROFILE_ID}`)
      .send({ firstName: 'Test' });
    expect(res.status).toBe(401);
  });

  test('❌ Edit invalid profile — 404 aana chahiye', async () => {
    const res = await request(app)
      .put('/api/user/edit-profile/000000000000000000000000')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        firstName: 'Mark',
        lastName: 'Allen',
        designation: 'BIM Manager',
        company: 'Test Company',
        location: 'London, UK',
        experience: [],
        education: []
      });
    expect(res.status).toBe(404);
  });

});


// import request from 'supertest';
// import app from '../app.js';
// import mongoose from 'mongoose';
// import redisClient from '../config/redis.js';
// import { connectDB } from '../db.js';

// jest.setTimeout(30000);

// const PROFILE_ID = '69d780ab57932af25d4c71e9';  // 👈 profile _id
// const USER_ID = '69d780ab57932af25d4c71e7';      // 👈 userId
// let authToken;

// describe('👤 Profile Tests', () => {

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

//   // Test 1 — Get all profiles
//   test('✅ Get all profiles — 200 aana chahiye', async () => {
//     const res = await request(app)
//       .get('/api/user/all-profiles')
//       .set('Authorization', `Bearer ${authToken}`);
//     expect(res.status).toBe(200);
//     expect(res.body.profiles).toBeDefined();
//     expect(Array.isArray(res.body.profiles)).toBe(true);
//   });

//   // Test 2 — Get all profiles without auth
//   test('❌ Get all profiles without auth — 401 aana chahiye', async () => {
//     const res = await request(app)
//       .get('/api/user/all-profiles');
//     expect(res.status).toBe(401);
//   });

//   // Test 3 — Get own profile
//   test('✅ Get own profile — 200 aana chahiye', async () => {
//     const res = await request(app)
//       .get('/api/user/profile')
//       .set('Authorization', `Bearer ${authToken}`);
//     expect(res.status).toBe(200);
//     expect(res.body.userProfile).toBeDefined();
//   });

//   // Test 4 — Get own profile without auth
//   test('❌ Get own profile without auth — 401 aana chahiye', async () => {
//     const res = await request(app)
//       .get('/api/user/profile');
//     expect(res.status).toBe(401);
//   });

//   // Test 5 — Get profile by userId
//   test('✅ Get profile by userId — 200 aana chahiye', async () => {
//     const res = await request(app)
//       .get(`/api/user/profile/${USER_ID}`)
//       .set('Authorization', `Bearer ${authToken}`);
//     expect(res.status).toBe(200);
//     expect(res.body.userProfile).toBeDefined();
//     expect(res.body.userProfile.userId).toBeDefined();
//   });

//   // Test 6 — Get profile by userId without auth
//   test('❌ Get profile by userId without auth — 401 aana chahiye', async () => {
//     const res = await request(app)
//       .get(`/api/user/profile/${USER_ID}`);
//     expect(res.status).toBe(401);
//   });

//   // Test 7 — Get profile by invalid userId
//   test('❌ Get profile by invalid userId — 404 aana chahiye', async () => {
//     const res = await request(app)
//       .get('/api/user/profile/000000000000000000000000')
//       .set('Authorization', `Bearer ${authToken}`);
//     expect(res.status).toBe(404);
//   });

//   // Test 8 — Edit profile
//   test('✅ Edit profile — 200 aana chahiye', async () => {
//     const res = await request(app)
//       .put(`/api/user/edit-profile/${PROFILE_ID}`)
//       .set('Authorization', `Bearer ${authToken}`)
//       .send({
//         firstName: 'Mark',
//         lastName: 'Allen',
//         designation: 'BIM Manager',
//         company: 'Test Company',
//         location: 'London, UK',
//         experience: [{
//           title: 'BIM Manager',
//            position: 'Senior BIM Manager', 
//           company: 'Test Co',
//           startDate: '2020-01-01',
//           endDate: '2023-01-01'
//         }],
//         education: [{
//           degree: 'BSc Architecture',
//           institution: 'Test University',
//           startDate: '2015-01-01',
//           endDate: '2019-01-01'
//         }]
//       });
//     expect(res.status).toBe(200);
//     expect(res.body.userProfile).toBeDefined();
//     expect(res.body.message).toBe('User profile updated');
//   });

//   // Test 9 — Edit profile without auth
//   test('❌ Edit profile without auth — 401 aana chahiye', async () => {
//     const res = await request(app)
//       .put(`/api/user/edit-profile/${PROFILE_ID}`)
//       .send({ firstName: 'Test' });
//     expect(res.status).toBe(401);
//   });

//   // Test 10 — Edit invalid profile
//   test('❌ Edit invalid profile — 404 aana chahiye', async () => {
//     const res = await request(app)
//       .put('/api/user/edit-profile/000000000000000000000000')
//       .set('Authorization', `Bearer ${authToken}`)
//       .send({
//         firstName: 'Mark',
//         lastName: 'Allen',
//         designation: 'BIM Manager',
//         company: 'Test Company',
//         location: 'London, UK',
//         experience: [],
//         education: []
//       });
//     expect(res.status).toBe(404);
//   });

// });