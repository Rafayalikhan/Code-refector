# 📈 SCALABILITY & PERFORMANCE REPORT — BIMrely Backend Server

**Auditor**: Principal Scalability Engineer Review  
**Date**: 2026-05-27  
**Codebase**: `BR_Backend_server`  

---

## 1. Executive Summary

The current architecture is not equipped to scale beyond **100 concurrent active users** or handle high volumes of transaction data (likes, comments, notifications, search). The reliance on serverless deployment on Vercel conflicts with core stateful/long-running operations (such as Puppeteer scraping, WebSockets, cron jobs, and database connection pools).

---

## 2. Key Scalability Bottlenecks

### 2.1 Database Connection Pool Exhaustion on Serverless Cold Starts — 🔴 CRITICAL

```javascript
// db.js
const options = {
    maxPoolSize: 50,
    minPoolSize: 10,
    // ...
};
```

In a traditional persistent container (Docker, VM), a pool size of 50 is fine. However, in a serverless environment like Vercel:
- Every cold start or concurrent request can spin up a new serverless function instance.
- Each instance runs `db.js` and creates its own connection pool of up to 50 connections.
- With only 100 concurrent requests, you can easily exceed MongoDB Atlas connection limits (often capped at 100-500 connections on shared/starter tiers), leading to `Connection timeout` errors and complete service downtime.

### 2.2 Massive File Sizes & Memory Overhead — 🔴 HIGH

The monolithic files `postController.js` (4,479 lines) and `aecScrapingService.js` (77KB) increase node compilation/parsing overhead on every execution. In serverless cold starts, this latency directly contributes to slow API responses and timeouts.

### 2.3 Sequential `await` in Notification and Messaging Loops — 🔴 CRITICAL

```javascript
// postController.js:2379 - loop with sequential await
const notificationPromises = allUsers.map(async (targetUser) => {
  const notification = new Notification({ ... });
  await notification.save(); // ⚠️ WAITS FOR DB ON EVERY SINGLE USER

  pusher.trigger('article-channel', 'new-issue', { ... }); // ⚠️ HTTP REQUEST INSIDE LOOP
});
```

**The Math**:
If there are 500 users in the system and an issue is created:
1. The endpoint queries all 500 users.
2. It loops through them and executes `await notification.save()` sequentially.
3. If each database save takes 50ms, this loop alone takes **25 seconds**!
4. It also calls Pusher's HTTP trigger 500 times.
5. The API request will hit Vercel's 10-second timeout limit, fail, and leave notifications partially sent.

---

## 3. Database Performance & Optimization

### 3.1 Unindexed Queries (Full Table Scans) — 🔴 HIGH

While indexes have been added to some schemas recently:
```javascript
// Models/userModel.js
UserSchema.index({ email: 1 });
UserSchema.index({ role: 1 });
```

Several critical queries remain completely unindexed or poorly indexed:
- **Mention search**: Queries like `User.find({ $or: [ { firstName: ... }, { lastName: ... }, { email: ... } ] })` do full collection scans because they use case-insensitive, unsanitized `$regex` matches on multiple fields.
- **Likes lookup**: Finding whether a user liked an article involves searching an array of objects `job.likedBy.findIndex(...)` loaded entirely into memory, instead of using index-backed subdocument queries or separate relational collections.

### 3.2 Subdocument Bloat (Comments & Nested Replies) — 🔴 CRITICAL

```javascript
const ArticleSchema = new Schema({
  // ...
  comments: [CommentSchema], // ⚠️ EMBEDDED ARRAY
});
```

In MongoDB, a single document has a strict **16MB limit**. 
- If an article goes viral and gets thousands of comments (each containing nested reply subdocuments, user profiles, and image metadata), the Article document will eventually exceed the 16MB threshold.
- The document will become corrupt or fail to save.
- Loading the article will fetch megabytes of comments from the database even if the user only wants to see the main text, creating huge network and memory bottlenecks.

---

## 4. Redis Caching Patterns

### 4.1 Caching Full User Objects Without Expiry Handling — 🟡 MEDIUM

```javascript
// UserController.js:132
const tokenCacheKey = `userToken:${existUser._id}`;
await redisClient.setEx(tokenCacheKey, 3600, token);
```

While token caching is used, the cache is active for 1 hour. However:
- If a user's role is updated or their account is suspended, they remain authenticated with old permissions because the API verifies tokens against the cache without invalidation hooks.
- Active profile updates do not invalidate the cached token/user data, causing stale data issues in the frontend.

### 4.2 Single Instance Redis Point of Failure — 🟡 MEDIUM

The redis client configures a single URL `process.env.REDIS_URL || 'redis://localhost:6379'`. 
- No cluster mode or sentinel configuration exists.
- If Redis is down, authentication fallback is inconsistent (some routes catch errors but others crash completely due to missing try/catch around Redis calls).

---

## 5. Web Scraping Bottlenecks

### 5.1 Puppeteer Memory Exhaustion & Concurrency Limits — 🔴 CRITICAL

In [services/index.js](file:///e:/bimrley-backend/BR_Backend_server/services/index.js) and `aecScrapingService.js`:
- Scraping tasks launch full headless Chrome instances (`puppeteer.launch({ args: ['--no-sandbox'] })`) directly on the backend server.
- Each Chrome instance consumes **150MB to 300MB of RAM**.
- If multiple scrape requests are triggered concurrently, the server will quickly run out of memory, crash, and drop all active connections.

### 5.2 Serverless Scraper Lifecycle Fails — 🔴 CRITICAL

Scraping pages with Puppeteer can take **30-90 seconds**.
- Serverless functions (Vercel, AWS Lambda) are designed for ephemeral, fast-execution (typically <10s default timeouts).
- Puppeteer processes will be abruptly killed mid-scrape on serverless, leaving open zombie Chrome processes or failing to complete the scrape at all.
- Scraping must be offloaded to a dedicated worker server or background runner (e.g., AWS ECS, Render, or a VPS).

---

## 6. Notification & Messaging Architecture

### 6.1 Inline Event Dispatching — 🔴 HIGH

Real-time notifications are triggered directly within the HTTP request lifecycle:
```javascript
// Inside commentArticle handler:
await notification.save();
pusher.trigger('article-channel', 'new-comment', { ... });
res.status(200).json({ ... });
```

**The Scalability Risk**:
- If Pusher is slow or experiencing downtime, the client's API call will hang, wait for the timeout, and fail, even though the comment was successfully created.
- Business operations are coupled to third-party availability.
- **Solution**: Decouple notification dispatching to a background event queue (like BullMQ, RabbitMQ, or Amazon SQS).

---

## 7. High-Load Remediation Plan

```mermaid
graph TD
    A[Client Request] --> B[API Gateway / Load Balancer]
    B --> C[Express API Instances]
    C --> D[BullMQ Queue Manager]
    D --> E[(Redis)]
    D --> F[Dedicated Background Workers]
    F --> G[Puppeteer Scrapers]
    F --> H[Pusher / Email Dispatches]
    C --> I[(MongoDB Replica Set)]
```

### 7.1 Database Restructuring
1. **Move Comments and Replies to Separate Collections**:
   Instead of nesting `comments` inside `ArticleSchema`, create a `Comment` model referencing the `articleId`. Use index-backed pagination to fetch comments in chunks (e.g., 20 at a time).
2. **Add Compound Indexes**:
   - `ArticleSchema`: `{ userId: 1, createdAt: -1 }`
   - `CommentSchema`: `{ articleId: 1, createdAt: -1 }`

### 7.2 Async Notification Queue (BullMQ)
1. Trigger event to a local Redis queue instead of waiting for database saves and Pusher HTTP calls inline.
2. An independent background worker processes the queue and performs saves and notifications asynchronously.
3. This reduces API response times from several seconds to **under 100ms**.

### 7.3 Offload Scraping Tasks
1. Extract Puppeteer scrapers completely from the API repository.
2. Deploy the scraper service on a server with persistent memory (like a simple AWS EC2 or DigitalOcean Droplet).
3. Schedule scraping via external cron (e.g., GitHub Actions, Vercel Cron, or a system-level crontab) and post the results to the API via an authorized webhook.
